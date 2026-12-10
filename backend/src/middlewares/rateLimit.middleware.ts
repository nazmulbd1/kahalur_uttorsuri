import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { sendError } from "../utils/apiResponse";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    return sendError(res, m.rateLimit.api, 429, null, "RATE_LIMIT_EXCEEDED");
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    return sendError(res, m.rateLimit.auth, 429, null, "RATE_LIMIT_EXCEEDED");
  },
});

export const resendOtpLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const clientIp = ipKeyGenerator(req.ip || "127.0.0.1");
    return `${req.path}:${clientIp}:${email}`;
  },
  handler: (req, res) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    return sendError(res, m.rateLimit.resendOtp, 429, null, "OTP_RATE_LIMITED");
  },
});

export const reactionLimiter = rateLimit({
  windowMs: 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    if (req.user?._id) return `user:${String(req.user._id)}`;
    return ipKeyGenerator(req.ip || "127.0.0.1");
  },
  handler: (req, res) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    return sendError(
      res,
      m.rateLimit.reaction,
      429,
      null,
      "REACTION_RATE_LIMITED"
    );
  },
});
