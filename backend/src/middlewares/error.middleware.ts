import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";
import { sendError } from "../utils/apiResponse";
import { env } from "../config/env";
import { DEFAULT_LOCALE, getMessages } from "../locales";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  next(new AppError(m.common.routeNotFound(req.originalUrl), 404, "ROUTE_NOT_FOUND"));
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  let statusCode = err?.statusCode || 500;
  let code = err?.code || "INTERNAL_ERROR";
  let message = err?.message || m.common.serverError;
  let data = err?.data ?? null;

  if (err instanceof ZodError) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = err.issues[0]?.message || m.common.validationError;
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === "LIMIT_FILE_SIZE") {
      code = "FILE_TOO_LARGE";
      message = m.common.fileTooLarge;
    } else if (
      err.code === "LIMIT_FILE_COUNT" ||
      err.code === "LIMIT_UNEXPECTED_FILE"
    ) {
      code = "TOO_MANY_FILES";
      message = m.common.tooManyFiles;
    } else {
      code = "FILE_UPLOAD_ERROR";
      message = err.message || m.common.fileUploadError;
    }
  } else if (err?.name === "CastError") {
    statusCode = 400;
    code = "INVALID_ID";
    message = m.common.invalidId;
  } else if (err?.code === 11000) {
    statusCode = 409;
    const dupField = Object.keys(err.keyPattern || {})[0];
    if (dupField === "email") {
      code = "DUPLICATE_EMAIL";
      message = m.common.duplicateEmail;
    } else if (dupField === "phone") {
      code = "DUPLICATE_PHONE";
      message = m.common.duplicatePhone;
    } else if (dupField === "name" || dupField === "slug") {
      code = "DUPLICATE_NAME_OR_SLUG";
      message = m.common.duplicateNameOrSlug;
    } else {
      code = "DUPLICATE_ENTRY";
      message = m.common.duplicateEntry;
    }
  } else if (err?.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    const firstErr = Object.values(err.errors || {})[0] as any;
    message = firstErr?.message || m.common.validationError;
  } else if (
    err?.name === "JsonWebTokenError" ||
    err?.name === "TokenExpiredError"
  ) {
    statusCode = 401;
    code = "INVALID_TOKEN";
    message = m.common.invalidToken;
  }

  if (!env.IS_PROD && statusCode >= 500) {
    console.error("Server Error:", err);
  }

  return sendError(res, message, statusCode, data, code);
}
