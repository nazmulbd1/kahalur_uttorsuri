import type { NextFunction, Request, Response } from "express";
import { User } from "../models/User";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "../services/token.service";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";
import { DEFAULT_LOCALE, getMessages } from "../locales";

export const protect = catchAsync(
  async (req: Request, _res: Response, next: NextFunction) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    let token: string | undefined = req.cookies?.[ACCESS_COOKIE_NAME];

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return next(new AppError(m.auth.loginRequired, 401, "UNAUTHORIZED"));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(new AppError(m.common.invalidToken, 401, "INVALID_TOKEN"));
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return next(new AppError(m.auth.userNotFound, 401, "USER_NOT_FOUND"));
    }

    req.user = user;
    next();
  }
);

export const optionalProtect = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    let token: string | undefined = req.cookies?.[ACCESS_COOKIE_NAME];
    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (token) {
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.userId);
      if (user && user.status === "approved" && user.emailVerified) {
        req.user = user;
      }
    }
  } catch {
    // Public fallback if token is absent/invalid
  }
  next();
};

export function requireApproved(req: Request, _res: Response, next: NextFunction) {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  if (!req.user) {
    return next(new AppError(m.auth.loginRequired, 401, "UNAUTHORIZED"));
  }
  if (!req.user.emailVerified) {
    return next(
      new AppError(m.auth.emailNotVerified, 403, "EMAIL_NOT_VERIFIED", {
        email: req.user.email,
        emailVerified: false,
      })
    );
  }
  if (req.user.status === "deletion_requested") {
    return next(
      new AppError(m.auth.deletionPending, 403, "DELETION_PENDING")
    );
  }
  if (req.user.status === "pending") {
    return next(new AppError(m.auth.accountPending, 403, "ACCOUNT_PENDING"));
  }
  if (req.user.status === "rejected") {
    return next(new AppError(m.auth.accountRejected, 403, "ACCOUNT_REJECTED"));
  }
  if (req.user.status === "suspended") {
    return next(new AppError(m.auth.accountSuspended, 403, "ACCOUNT_SUSPENDED"));
  }
  next();
}

export function requireChatAccess(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  if (!req.user) {
    return next(new AppError(m.auth.loginRequired, 401, "UNAUTHORIZED"));
  }
  if (req.user.status !== "approved") {
    return next(
      new AppError(m.auth.accountNotApproved, 403, "ACCOUNT_NOT_APPROVED")
    );
  }
  if (req.user.chatAccess !== "approved") {
    return next(
      new AppError(
        req.user.chatAccess === "removed"
          ? m.chat.removedForbidden
          : m.chat.accessDenied,
        403,
        req.user.chatAccess === "removed" ? "CHAT_REMOVED" : "CHAT_ACCESS_DENIED"
      )
    );
  }
  next();
}
