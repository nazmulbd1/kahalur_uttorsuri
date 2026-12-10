import type { Request, Response } from "express";
import type { Types } from "mongoose";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { User, type CoreUserStatus } from "../models/User";
import { RefreshSession } from "../models/RefreshSession";
import { AuditLog } from "../models/AuditLog";
import {
  ACCESS_TOKEN_MAX_AGE_MS,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_MAX_AGE_MS,
  clearAuthCookies,
  hashToken,
  setAccessCookie,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../services/token.service";
import { deleteImage, uploadImage } from "../services/upload.service";
import { disconnectRemovedUser } from "../services/chat.service";
import { sendDeletionRequestedEmail, sendOtpEmail, sendPasswordResetOtpEmail } from "../services/email";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";
import { serializeUser } from "../utils/serializers";
import { normalizeBdPhone } from "../validators/auth.validator";

const OTP_EXPIRY_MS = 3 * 60 * 1000;
const OTP_COOLDOWN_MS = 3 * 60 * 1000;
const OTP_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_OTP_DAILY = 3;
const MAX_OTP_ATTEMPTS = 5;
const MAX_SESSIONS_PER_USER = 20;

function checkAndPrepareOtpQuota(params: {
  windowStart?: Date;
  dailyCount?: number;
  lastSentAt?: Date;
  now: Date;
  locale: "en" | "bn";
}) {
  const m = getMessages(params.locale);
  const { windowStart, dailyCount = 0, lastSentAt, now } = params;

  const isWindowExpired =
    !windowStart || now.getTime() - windowStart.getTime() >= OTP_DAILY_WINDOW_MS;
  const effectiveWindowStart = isWindowExpired ? now : windowStart;
  const effectiveCount = isWindowExpired ? 0 : dailyCount;

  if (effectiveCount >= MAX_OTP_DAILY) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(
        (OTP_DAILY_WINDOW_MS - (now.getTime() - effectiveWindowStart.getTime())) /
          1000
      )
    );
    throw new AppError(m.auth.otpDailyLimit, 429, "OTP_DAILY_LIMIT_REACHED", {
      retryAfterSeconds,
      remainingToday: 0,
    });
  }

  if (
    lastSentAt &&
    now.getTime() - lastSentAt.getTime() < OTP_COOLDOWN_MS
  ) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((OTP_COOLDOWN_MS - (now.getTime() - lastSentAt.getTime())) / 1000)
    );
    throw new AppError(
      m.auth.otpCooldownWait(retryAfterSeconds),
      429,
      "OTP_COOLDOWN",
      {
        retryAfterSeconds,
        remainingToday: MAX_OTP_DAILY - effectiveCount,
      }
    );
  }

  const nextDailyCount = effectiveCount + 1;
  return {
    nextWindowStart: effectiveWindowStart,
    nextDailyCount,
    remainingToday: MAX_OTP_DAILY - nextDailyCount,
  };
}

async function createUserSession(
  userId: Types.ObjectId | string,
  refreshToken: string,
  req: Request
) {
  const now = new Date();
  await RefreshSession.create({
    user: userId,
    tokenHash: hashToken(refreshToken),
    userAgent: String(req.headers["user-agent"] || "").slice(0, 300),
    lastUsedAt: now,
    expiresAt: new Date(now.getTime() + REFRESH_TOKEN_MAX_AGE_MS),
  });

  // প্রতি ইউজারের সর্বোচ্চ ২০টি সাম্প্রতিক সেশন রেখে পুরনোগুলো পরিষ্কার
  const sessions = await RefreshSession.find({ user: userId })
    .sort({ lastUsedAt: -1 })
    .select("_id")
    .lean();
  if (sessions.length > MAX_SESSIONS_PER_USER) {
    const staleIds = sessions.slice(MAX_SESSIONS_PER_USER).map((s) => s._id);
    await RefreshSession.deleteMany({ _id: { $in: staleIds } });
  }
}

function generateNumericOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export const register = catchAsync(async (req: Request, res: Response) => {
  const locale = req.locale || DEFAULT_LOCALE;
  const m = getMessages(locale);

  const {
    name,
    fatherName,
    phone,
    email,
    dateOfBirth,
    bloodGroup,
    gender,
    religion,
    maritalStatus,
    orgPosition,
    profession,
    occupation,
    presentAddress,
    permanentAddress,
    education,
    motivation,
    reason,
    preferredLang,
    password,
  } = req.body;

  const normalizedPhone = normalizeBdPhone(phone);

  const existing = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { phone: normalizedPhone }],
  });
  if (existing) {
    if (existing.email === email.toLowerCase()) {
      throw new AppError(m.auth.registerEmailExists, 409, "DUPLICATE_EMAIL");
    }
    throw new AppError(m.auth.registerPhoneExists, 409, "DUPLICATE_PHONE");
  }

  let avatar = { url: "", publicId: "" };
  if (req.file) {
    const uploaded = await uploadImage(req.file, "avatars");
    avatar = { url: uploaded.url, publicId: uploaded.publicId || "" };
  }

  const otp = generateNumericOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const now = new Date();
  const userLang =
    preferredLang === "bn" || preferredLang === "en" ? preferredLang : locale;

  const user = await User.create({
    name,
    fatherName,
    phone: normalizedPhone,
    email: email.toLowerCase(),
    dateOfBirth,
    bloodGroup,
    gender: gender || "",
    religion: religion || "",
    maritalStatus: maritalStatus || "",
    orgPosition: orgPosition || "",
    occupation: occupation || profession || "",
    presentAddress,
    permanentAddress,
    education,
    reason: reason || motivation || "",
    preferredLang: userLang,
    password,
    avatar,
    role: "member",
    status: "pending",
    chatAccess: "none",
    emailVerified: false,
    otpHash,
    otpExpiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
    otpAttempts: 0,
    otpLastSentAt: now,
    otpDailyCount: 1,
    otpWindowStart: now,
  });

  const emailSent = await sendOtpEmail(
    user.email,
    user.name,
    otp,
    user.preferredLang
  );
  if (!emailSent) {
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpLastSentAt = undefined;
    user.otpDailyCount = 0;
    user.otpWindowStart = undefined;
    await user.save({ validateBeforeSave: false });
    throw new AppError(
      m.auth.otpDeliveryFailed,
      503,
      "EMAIL_DELIVERY_FAILED",
      { email: user.email, emailVerified: false }
    );
  }

  return sendSuccess(
    res,
    { email: user.email, user: serializeUser(user) },
    m.auth.registerSuccess,
    201
  );
});

export const verifyEmail = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const { email, otp } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+otpHash"
  );

  if (!user) {
    throw new AppError(m.auth.invalidOtpOrEmail, 400, "INVALID_OTP");
  }

  if (user.emailVerified) {
    return sendSuccess(
      res,
      { email: user.email, emailVerified: true },
      m.auth.emailAlreadyVerified
    );
  }

  if (!user.otpHash || !user.otpExpiresAt) {
    throw new AppError(m.auth.otpNotFound, 400, "OTP_NOT_FOUND");
  }

  if (user.otpExpiresAt.getTime() < Date.now()) {
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    await user.save({ validateBeforeSave: false });
    throw new AppError(m.auth.otpExpired, 400, "OTP_EXPIRED");
  }

  const isValidOtp = await bcrypt.compare(otp, user.otpHash);
  if (!isValidOtp) {
    user.otpAttempts = (user.otpAttempts || 0) + 1;

    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      user.otpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      throw new AppError(m.auth.otpMaxAttempts, 400, "OTP_MAX_ATTEMPTS");
    }

    await user.save({ validateBeforeSave: false });
    const remaining = MAX_OTP_ATTEMPTS - user.otpAttempts;
    throw new AppError(
      m.auth.otpWrongRemaining(remaining),
      400,
      "OTP_INVALID"
    );
  }

  user.emailVerified = true;
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpAttempts = 0;
  await user.save({ validateBeforeSave: false });

  return sendSuccess(
    res,
    { email: user.email, emailVerified: true },
    m.auth.emailVerifiedSuccess
  );
});

export const resendOtp = catchAsync(async (req: Request, res: Response) => {
  const locale = req.locale || DEFAULT_LOCALE;
  const m = getMessages(locale);
  const { email } = req.body;
  const genericMessage = m.auth.resendGeneric;

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user || user.emailVerified) {
    return sendSuccess(res, { email }, genericMessage);
  }

  const now = new Date();
  const prevSnapshot = {
    otpHash: user.otpHash,
    otpExpiresAt: user.otpExpiresAt,
    otpAttempts: user.otpAttempts,
    otpLastSentAt: user.otpLastSentAt,
    otpDailyCount: user.otpDailyCount,
    otpWindowStart: user.otpWindowStart,
  };

  const quota = checkAndPrepareOtpQuota({
    windowStart: user.otpWindowStart,
    dailyCount: user.otpDailyCount,
    lastSentAt: user.otpLastSentAt,
    now,
    locale,
  });

  const otp = generateNumericOtp();
  const otpHash = await bcrypt.hash(otp, 10);

  user.otpHash = otpHash;
  user.otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
  user.otpAttempts = 0;
  user.otpLastSentAt = now;
  user.otpDailyCount = quota.nextDailyCount;
  user.otpWindowStart = quota.nextWindowStart;
  await user.save({ validateBeforeSave: false });

  const emailSent = await sendOtpEmail(
    user.email,
    user.name,
    otp,
    user.preferredLang === "bn" ? "bn" : "en"
  );
  if (!emailSent) {
    user.otpHash = prevSnapshot.otpHash;
    user.otpExpiresAt = prevSnapshot.otpExpiresAt;
    user.otpAttempts = prevSnapshot.otpAttempts;
    user.otpLastSentAt = prevSnapshot.otpLastSentAt;
    user.otpDailyCount = prevSnapshot.otpDailyCount;
    user.otpWindowStart = prevSnapshot.otpWindowStart;
    await user.save({ validateBeforeSave: false });
    throw new AppError(
      m.auth.otpDeliveryFailed,
      503,
      "EMAIL_DELIVERY_FAILED",
      { email: user.email, emailVerified: false }
    );
  }

  return sendSuccess(
    res,
    {
      email: user.email,
      remainingToday: quota.remainingToday,
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
    },
    genericMessage
  );
});

/** পাসওয়ার্ড রিসেটের জন্য ৬ ডিজিটের কোড পাঠানো (দৈনিক ৩ বার ও ৩ মিনিট কুলডাউন আলাদা) */
export const forgotPassword = catchAsync(
  async (req: Request, res: Response) => {
    const locale = req.locale || DEFAULT_LOCALE;
    const m = getMessages(locale);
    const { email } = req.body;
    const genericMessage = m.auth.forgotGeneric;

    const user = await User.findOne({
      email: email.toLowerCase(),
      isPlaceholder: { $ne: true },
    });

    if (!user || user.status === "rejected") {
      return sendSuccess(
        res,
        {
          email,
          cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
          expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
        },
        genericMessage
      );
    }

    const now = new Date();
    const prevSnapshot = {
      resetOtpHash: user.resetOtpHash,
      resetOtpExpiresAt: user.resetOtpExpiresAt,
      resetOtpAttempts: user.resetOtpAttempts,
      resetOtpLastSentAt: user.resetOtpLastSentAt,
      resetOtpDailyCount: user.resetOtpDailyCount,
      resetOtpWindowStart: user.resetOtpWindowStart,
    };

    const quota = checkAndPrepareOtpQuota({
      windowStart: user.resetOtpWindowStart,
      dailyCount: user.resetOtpDailyCount,
      lastSentAt: user.resetOtpLastSentAt,
      now,
      locale,
    });

    const otp = generateNumericOtp();
    const otpHash = await bcrypt.hash(otp, 10);

    user.resetOtpHash = otpHash;
    user.resetOtpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = now;
    user.resetOtpDailyCount = quota.nextDailyCount;
    user.resetOtpWindowStart = quota.nextWindowStart;
    await user.save({ validateBeforeSave: false });

    const emailSent = await sendPasswordResetOtpEmail(
      user.email,
      user.name,
      otp,
      user.preferredLang === "bn" ? "bn" : "en"
    );
    if (!emailSent) {
      user.resetOtpHash = prevSnapshot.resetOtpHash;
      user.resetOtpExpiresAt = prevSnapshot.resetOtpExpiresAt;
      user.resetOtpAttempts = prevSnapshot.resetOtpAttempts;
      user.resetOtpLastSentAt = prevSnapshot.resetOtpLastSentAt;
      user.resetOtpDailyCount = prevSnapshot.resetOtpDailyCount;
      user.resetOtpWindowStart = prevSnapshot.resetOtpWindowStart;
      await user.save({ validateBeforeSave: false });
      throw new AppError(
        m.auth.resetOtpDeliveryFailed,
        503,
        "EMAIL_DELIVERY_FAILED"
      );
    }

    return sendSuccess(
      res,
      {
        email: user.email,
        remainingToday: quota.remainingToday,
        cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
        expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      },
      genericMessage
    );
  }
);

/** OTP যাচাই করে নতুন পাসওয়ার্ড সেট করা */
export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const { email, otp, newPassword } = req.body;

  const user = await User.findOne({
    email: email.toLowerCase(),
    isPlaceholder: { $ne: true },
  }).select("+resetOtpHash +password");

  if (!user || !user.resetOtpHash || !user.resetOtpExpiresAt) {
    throw new AppError(m.auth.resetOtpNotFound, 400, "OTP_NOT_FOUND");
  }

  if (user.resetOtpExpiresAt.getTime() < Date.now()) {
    user.resetOtpHash = undefined;
    user.resetOtpExpiresAt = undefined;
    user.resetOtpAttempts = 0;
    await user.save({ validateBeforeSave: false });
    throw new AppError(m.auth.resetOtpExpired, 400, "OTP_EXPIRED");
  }

  const isValidOtp = await bcrypt.compare(otp, user.resetOtpHash);
  if (!isValidOtp) {
    user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
    if (user.resetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      user.resetOtpHash = undefined;
      user.resetOtpExpiresAt = undefined;
      user.resetOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      throw new AppError(
        m.auth.resetOtpMaxAttempts,
        400,
        "OTP_MAX_ATTEMPTS"
      );
    }

    await user.save({ validateBeforeSave: false });
    const remaining = MAX_OTP_ATTEMPTS - user.resetOtpAttempts;
    throw new AppError(
      m.auth.otpWrongRemaining(remaining),
      400,
      "OTP_INVALID"
    );
  }

  user.password = newPassword;
  user.resetOtpHash = undefined;
  user.resetOtpExpiresAt = undefined;
  user.resetOtpAttempts = 0;
  user.refreshTokenHash = undefined;
  user.prevRefreshTokenHash = undefined;
  await user.save();

  await RefreshSession.deleteMany({ user: user._id });
  clearAuthCookies(res, req);

  return sendSuccess(res, null, m.auth.passwordResetSuccess);
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const rawIdentifier =
    req.body.identifier || req.body.email || req.body.phone || "";
  const { password } = req.body;

  const trimmed = String(rawIdentifier).trim();
  const isEmail = trimmed.includes("@");
  const query = isEmail
    ? { email: trimmed.toLowerCase(), isPlaceholder: { $ne: true } }
    : {
        isPlaceholder: { $ne: true },
        $or: [
          { phone: normalizeBdPhone(trimmed) },
          { phone: trimmed },
        ],
      };

  const user = await User.findOne(query).select("+password");
  if (!user) {
    throw new AppError(m.auth.invalidCredentials, 401, "INVALID_CREDENTIALS");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError(m.auth.invalidCredentials, 401, "INVALID_CREDENTIALS");
  }

  if (!user.emailVerified) {
    clearAuthCookies(res);
    return res.status(403).json({
      success: false,
      code: "EMAIL_NOT_VERIFIED",
      message: m.auth.emailNotVerified,
      data: { email: user.email, emailVerified: false },
    });
  }

  if (user.status === "deletion_requested") {
    const payload = { userId: String(user._id), role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await createUserSession(user._id, refreshToken, req);
    user.lastSeen = new Date();
    await user.save({ validateBeforeSave: false });

    setAuthCookies(res, accessToken, refreshToken, req);

    return res.status(200).json({
      success: true,
      code: "DELETION_PENDING",
      message: m.auth.deletionPending,
      data: { user: serializeUser(user), code: "DELETION_PENDING" },
    });
  }

  if (user.status !== "approved") {
    clearAuthCookies(res, req);
    const statusMsg =
      user.status === "pending"
        ? m.auth.statusPendingLogin
        : user.status === "rejected"
        ? m.auth.statusRejectedLogin
        : m.auth.statusSuspendedLogin;
    return sendSuccess(res, { user: serializeUser(user) }, statusMsg, 200);
  }

  const payload = { userId: String(user._id), role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await createUserSession(user._id, refreshToken, req);
  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  setAuthCookies(res, accessToken, refreshToken, req);

  return sendSuccess(res, { user: serializeUser(user) }, m.auth.loginSuccess);
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    try {
      const h = hashToken(token);
      await RefreshSession.deleteMany({
        $or: [{ tokenHash: h }, { prevTokenHash: h }],
      });
    } catch {
      // ignore invalid refresh token on logout
    }
  }
  clearAuthCookies(res, req);
  return sendSuccess(res, null, m.auth.logoutSuccess);
});

export const refresh = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    throw new AppError(m.auth.refreshMissing, 401, "REFRESH_TOKEN_MISSING");
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    clearAuthCookies(res, req);
    throw new AppError(m.auth.refreshExpired, 401, "REFRESH_TOKEN_EXPIRED");
  }

  const user = await User.findById(decoded.userId).select(
    "+refreshTokenHash +prevRefreshTokenHash"
  );
  if (!user) {
    clearAuthCookies(res, req);
    throw new AppError(m.auth.sessionInvalid, 401, "INVALID_SESSION");
  }

  if (user.status !== "approved" && user.status !== "deletion_requested") {
    clearAuthCookies(res, req);
    throw new AppError(m.auth.accountNotApproved, 403, "ACCOUNT_NOT_APPROVED");
  }

  const now = new Date();
  const presentedHash = hashToken(token);

  // ১. বর্তমান ব্রাউজার সেশনের সাথে মিল আছে কি না দেখি
  const session = await RefreshSession.findOne({
    user: user._id,
    tokenHash: presentedHash,
  });

  if (session) {
    const payload = { userId: String(user._id), role: user.role };
    const newAccessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);

    // স্লাইডিং রোটেশন: ২ মিনিটের grace-সহ নতুন ৩৬৫ দিনের সেশন
    session.prevTokenHash = session.tokenHash;
    session.prevTokenGraceUntil = new Date(now.getTime() + 2 * 60 * 1000);
    session.tokenHash = hashToken(newRefreshToken);
    session.lastUsedAt = now;
    session.expiresAt = new Date(now.getTime() + REFRESH_TOKEN_MAX_AGE_MS);
    await session.save();

    user.lastSeen = now;
    await user.save({ validateBeforeSave: false });

    setAuthCookies(res, newAccessToken, newRefreshToken, req);
    return sendSuccess(res, { user: serializeUser(user) }, m.auth.tokenRefreshed);
  }

  // ২. একই ব্রাউজারে একাধিক ট্যাব একসাথে refresh করলে grace slot চেক (নতুন refreshToken নষ্ট না করে)
  const graceSession = await RefreshSession.findOne({
    user: user._id,
    prevTokenHash: presentedHash,
    prevTokenGraceUntil: { $gt: now },
  });

  if (graceSession) {
    const newAccessToken = signAccessToken({
      userId: String(user._id),
      role: user.role,
    });
    setAccessCookie(res, newAccessToken, req);
    return sendSuccess(res, { user: serializeUser(user) }, m.auth.tokenRefreshed);
  }

  // ৩. আগে থেকে লগইন থাকা ইউজারদের (RefreshSession মাইগ্রেশন) ব্যাকওয়ার্ড-কম্প্যাটিবিলিটি
  const legacyMatches =
    Boolean(user.refreshTokenHash) &&
    (presentedHash === user.refreshTokenHash ||
      presentedHash === user.prevRefreshTokenHash);

  if (legacyMatches) {
    const payload = { userId: String(user._id), role: user.role };
    const newAccessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);

    await createUserSession(user._id, newRefreshToken, req);
    user.refreshTokenHash = undefined;
    user.prevRefreshTokenHash = undefined;
    user.lastSeen = now;
    await user.save({ validateBeforeSave: false });

    setAuthCookies(res, newAccessToken, newRefreshToken, req);
    return sendSuccess(res, { user: serializeUser(user) }, m.auth.tokenRefreshed);
  }

  throw new AppError(m.auth.refreshExpired, 401, "REFRESH_TOKEN_EXPIRED");
});

export const getMe = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  if (!req.user) {
    throw new AppError(m.auth.loginRequired, 401, "UNAUTHORIZED");
  }
  if (req.user.status === "deletion_requested") {
    return res.status(200).json({
      success: true,
      code: "DELETION_PENDING",
      message: m.auth.deletionPending,
      data: serializeUser(req.user),
    });
  }
  if (req.user.status !== "approved") {
    throw new AppError(m.auth.accountNotApproved, 403, "ACCOUNT_NOT_APPROVED");
  }
  return sendSuccess(res, serializeUser(req.user), m.common.success);
});

/** ক্রস-ডোমেইন Socket.IO হ্যান্ডশেকের জন্য শর্ট-লাইভড টোকেন */
export const getSocketToken = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  if (!req.user) {
    throw new AppError(m.auth.loginRequired, 401, "UNAUTHORIZED");
  }
  const token = signAccessToken({
    userId: String(req.user._id),
    role: req.user.role,
  });
  return sendSuccess(res, { token }, m.common.success);
});

export const changePassword = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user!._id).select("+password");
    if (!user) {
      throw new AppError(m.auth.userNotFound, 404, "USER_NOT_FOUND");
    }

    const valid = await user.comparePassword(currentPassword);
    if (!valid) {
      throw new AppError(m.auth.currentPasswordWrong, 400, "WRONG_PASSWORD");
    }

    user.password = newPassword;
    user.refreshTokenHash = undefined;
    user.prevRefreshTokenHash = undefined;
    await user.save();
    await RefreshSession.deleteMany({ user: user._id });

    // বর্তমান ব্রাউজারটি নতুন পাসওয়ার্ডের পরেও লগইন রাখতে নতুন সেশন
    const payload = { userId: String(user._id), role: user.role };
    const newAccessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);
    await createUserSession(user._id, newRefreshToken, req);
    setAuthCookies(res, newAccessToken, newRefreshToken, req);

    return sendSuccess(res, null, m.auth.passwordChanged);
  }
);

export const updateProfile = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const user = await User.findById(req.user!._id);
  if (!user) {
    throw new AppError(m.auth.userNotFound, 404, "USER_NOT_FOUND");
  }

  const {
    name,
    email,
    phone,
    fatherName,
    dateOfBirth,
    bloodGroup,
    gender,
    religion,
    maritalStatus,
    orgPosition,
    profession,
    occupation,
    education,
    presentAddress,
    permanentAddress,
    bio,
    preferredLang,
  } = req.body;

  if (email && email.toLowerCase() !== user.email) {
    const dup = await User.findOne({
      email: email.toLowerCase(),
      _id: { $ne: user._id },
    });
    if (dup) throw new AppError(m.auth.profileEmailInUse, 409, "DUPLICATE_EMAIL");
    user.email = email.toLowerCase();
  }

  if (phone) {
    const normalized = normalizeBdPhone(phone);
    if (normalized !== user.phone) {
      const dup = await User.findOne({
        phone: normalized,
        _id: { $ne: user._id },
      });
      if (dup) throw new AppError(m.auth.profilePhoneInUse, 409, "DUPLICATE_PHONE");
      user.phone = normalized;
    }
  }

  if (name !== undefined) user.name = name;
  if (fatherName !== undefined) user.fatherName = fatherName;
  if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
  if (bloodGroup !== undefined) user.bloodGroup = bloodGroup;
  if (gender !== undefined) user.gender = gender;
  if (religion !== undefined) user.religion = religion;
  if (maritalStatus !== undefined) user.maritalStatus = maritalStatus;
  if (orgPosition !== undefined) user.orgPosition = orgPosition;
  if (occupation !== undefined || profession !== undefined) {
    user.occupation = occupation ?? profession;
  }
  if (education !== undefined) user.education = education;
  if (presentAddress !== undefined) user.presentAddress = presentAddress;
  if (permanentAddress !== undefined) user.permanentAddress = permanentAddress;
  if (bio !== undefined) user.bio = bio;
  if (preferredLang === "en" || preferredLang === "bn") {
    user.preferredLang = preferredLang;
  }

  if (req.file) {
    if (user.avatar?.publicId) {
      await deleteImage(user.avatar.publicId);
    }
    const uploaded = await uploadImage(req.file, "avatars");
    user.avatar = { url: uploaded.url, publicId: uploaded.publicId || "" };
  }

  await user.save();
  return sendSuccess(res, serializeUser(user), m.auth.profileUpdated);
});

export const updateAvatar = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  if (!req.file) {
    throw new AppError(m.auth.selectImage, 400, "MISSING_FILE");
  }
  const user = await User.findById(req.user!._id);
  if (!user) {
    throw new AppError(m.auth.userNotFound, 404, "USER_NOT_FOUND");
  }

  if (user.avatar?.publicId) {
    await deleteImage(user.avatar.publicId);
  }
  const uploaded = await uploadImage(req.file, "avatars");
  user.avatar = { url: uploaded.url, publicId: uploaded.publicId || "" };
  await user.save();

  return sendSuccess(res, serializeUser(user), m.auth.avatarUpdated);
});

/** ধাপ ১: সদস্যের অ্যাকাউন্ট ডিলিটের অনুরোধ */
export const requestDeleteAccount = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { password, reason } = req.body;

    const user = await User.findById(req.user!._id).select("+password");
    if (!user) {
      throw new AppError(m.auth.userNotFound, 404, "USER_NOT_FOUND");
    }

    if (user.role === "admin") {
      throw new AppError(
        m.auth.adminCannotRequestDeletion,
        403,
        "ADMIN_CANNOT_DELETE_SELF"
      );
    }

    if (user.status === "deletion_requested") {
      throw new AppError(
        m.auth.deletionAlreadyRequested,
        400,
        "DELETION_ALREADY_REQUESTED"
      );
    }

    const validPassword = await user.comparePassword(password);
    if (!validPassword) {
      throw new AppError(m.auth.currentPasswordWrong, 401, "WRONG_PASSWORD");
    }

    user.previousStatus = user.status as CoreUserStatus;
    user.status = "deletion_requested";
    user.deletionRequestedAt = new Date();
    user.deletionReason = reason ? String(reason).trim() : "";
    if (user.role === "moderator") {
      user.role = "member";
    }
    user.chatAccess = "removed";
    user.refreshTokenHash = undefined;
    user.prevRefreshTokenHash = undefined;
    await user.save({ validateBeforeSave: false });
    await RefreshSession.deleteMany({ user: user._id });

    clearAuthCookies(res, req);
    disconnectRemovedUser(String(user._id));

    await AuditLog.create({
      action: "ACCOUNT_DELETION_REQUESTED",
      actor: user._id,
      targetUser: { userId: user._id, name: user.name },
      meta: { previousStatus: user.previousStatus },
    });

    void sendDeletionRequestedEmail(
      user.email,
      user.name,
      user.preferredLang === "bn" ? "bn" : "en"
    );

    return sendSuccess(res, null, m.auth.deletionRequestedSuccess);
  }
);

/** মাঝের অবস্থা: সদস্য নিজে অ্যাকাউন্ট পুনরুদ্ধার করবে */
export const restoreAccount = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = await User.findById(req.user!._id);
    if (!user) {
      throw new AppError(m.auth.userNotFound, 404, "USER_NOT_FOUND");
    }

    if (user.status !== "deletion_requested") {
      throw new AppError(m.auth.notDeletionPending, 400, "NOT_DELETION_PENDING");
    }

    user.status = user.previousStatus || "approved";
    user.chatAccess = "none";
    user.previousStatus = undefined;
    user.deletionRequestedAt = undefined;
    user.deletionReason = "";
    user.deletedBy = undefined;
    await user.save({ validateBeforeSave: false });

    await AuditLog.create({
      action: "ACCOUNT_RESTORED_BY_USER",
      actor: user._id,
      targetUser: { userId: user._id, name: user.name },
      meta: { restoredStatus: user.status },
    });

    if (user.status !== "approved") {
      clearAuthCookies(res);
    }

    return sendSuccess(
      res,
      { user: serializeUser(user) },
      m.auth.accountRestoredSuccess
    );
  }
);
