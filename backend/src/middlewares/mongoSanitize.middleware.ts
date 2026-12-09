import type { NextFunction, Request, Response } from "express";

function sanitizeValue(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const cleaned: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      cleaned[key] = sanitizeValue(obj[key]);
    }
    return cleaned;
  }
  return val;
}

function sanitizeInPlace(target: Record<string, unknown>) {
  for (const key of Object.keys(target)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete target[key];
    } else {
      target[key] = sanitizeValue(target[key]);
    }
  }
}

/** Express 5 compatible NoSQL injection sanitizer */
export function mongoSanitize(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.params && typeof req.params === "object") {
    sanitizeInPlace(req.params as Record<string, unknown>);
  }
  if (req.query && typeof req.query === "object") {
    sanitizeInPlace(req.query as Record<string, unknown>);
  }
  next();
}
