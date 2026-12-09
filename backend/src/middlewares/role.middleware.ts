import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../models/User";
import { AppError } from "../utils/AppError";
import { DEFAULT_LOCALE, getMessages } from "../locales";

export function restrictTo(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    if (!req.user) {
      return next(new AppError(m.auth.loginRequired, 401, "UNAUTHORIZED"));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(m.auth.forbidden, 403, "FORBIDDEN"));
    }
    next();
  };
}
