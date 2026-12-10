import type { Request, Response } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { User, type CoreUserStatus } from "../models/User";
import { AuditLog } from "../models/AuditLog";
import {
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  hashToken,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../services/token.service";
import { deleteImage, uploadImage } from "../services/upload.service";
import { disconnectRemovedUser } from "../services/chat.service";
import { sendDeletionRequestedEmail, sendOtpEmail } from "../services/email";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";
import { serializeUser } from "../utils/serializers";
import { normalizeBdPhone } from "../validators/auth.validator";

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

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
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const { email } = req.body;
  const genericMessage = m.auth.resendGeneric;

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user || user.emailVerified) {
    return sendSuccess(res, { email }, genericMessage);
  }

  if (
    user.otpLastSentAt &&
    Date.now() - user.otpLastSentAt.getTime() < OTP_COOLDOWN_MS
  ) {
    throw new AppError(m.auth.otpCooldown, 429, "OTP_COOLDOWN");
  }

  const otp = generateNumericOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const now = new Date();

  user.otpHash = otpHash;
  user.otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
  user.otpAttempts = 0;
  user.otpLastSentAt = now;
  await user.save({ validateBeforeSave: false });

  const emailSent = await sendOtpEmail(
    user.email,
    user.name,
    otp,
    user.preferredLang === "bn" ? "bn" : "en"
  );
  if (!emailSent) {
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    user.otpLastSentAt = undefined;
    await user.save({ validateBeforeSave: false });
    throw new AppError(
      m.auth.otpDeliveryFailed,
      503,
      "EMAIL_DELIVERY_FAILED",
      { email: user.email, emailVerified: false }
    );
  }

  return sendSuccess(res, { email: user.email }, genericMessage);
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

    user.refreshTokenHash = hashToken(refreshToken);
    user.prevRefreshTokenHash = undefined;
    user.lastSeen = new Date();
    await user.save({ validateBeforeSave: false });

    setAuthCookies(res, accessToken, refreshToken);

    return res.status(200).json({
      success: true,
      code: "DELETION_PENDING",
      message: m.auth.deletionPending,
      data: { user: serializeUser(user), code: "DELETION_PENDING" },
    });
  }

  if (user.status !== "approved") {
    clearAuthCookies(res);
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

  user.refreshTokenHash = hashToken(refreshToken);
  user.prevRefreshTokenHash = undefined;
  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  setAuthCookies(res, accessToken, refreshToken);

  return sendSuccess(res, { user: serializeUser(user) }, m.auth.loginSuccess);
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    try {
      const decoded = verifyRefreshToken(token);
      await User.findByIdAndUpdate(decoded.userId, {
        $unset: { refreshTokenHash: 1, prevRefreshTokenHash: 1 },
      });
    } catch {
      // ignore invalid refresh token on logout
    }
  }
  clearAuthCookies(res);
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
    clearAuthCookies(res);
    throw new AppError(m.auth.refreshExpired, 401, "REFRESH_TOKEN_EXPIRED");
  }

  const user = await User.findById(decoded.userId).select(
    "+refreshTokenHash +prevRefreshTokenHash"
  );
  if (!user || !user.refreshTokenHash) {
    clearAuthCookies(res);
    throw new AppError(m.auth.sessionInvalid, 401, "INVALID_SESSION");
  }

  const presentedHash = hashToken(token);
  const matchesCurrent = presentedHash === user.refreshTokenHash;
  const matchesPrevious =
    Boolean(user.prevRefreshTokenHash) &&
    presentedHash === user.prevRefreshTokenHash;

  // একাধিক ট্যাব/রিকোয়েস্ট একসাথে refresh করলে race হতে পারে — তাই
  // সাম্প্রতিক পূর্বের টোকেনটিকেও গ্রহণ করি এবং কখনো পুরো সেশন মুছি না।
  if (!matchesCurrent && !matchesPrevious) {
    throw new AppError(m.auth.refreshExpired, 401, "REFRESH_TOKEN_EXPIRED");
  }

  if (user.status !== "approved" && user.status !== "deletion_requested") {
    clearAuthCookies(res);
    throw new AppError(m.auth.accountNotApproved, 403, "ACCOUNT_NOT_APPROVED");
  }

  const payload = { userId: String(user._id), role: user.role };
  const newAccessToken = signAccessToken(payload);
  const newRefreshToken = signRefreshToken(payload);

  // rotation: বর্তমান hash → grace slot, নতুন hash → current
  user.prevRefreshTokenHash = user.refreshTokenHash;
  user.refreshTokenHash = hashToken(newRefreshToken);
  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  setAuthCookies(res, newAccessToken, newRefreshToken);

  return sendSuccess(res, { user: serializeUser(user) }, m.auth.tokenRefreshed);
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
    await user.save();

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
    await user.save({ validateBeforeSave: false });

    clearAuthCookies(res);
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
