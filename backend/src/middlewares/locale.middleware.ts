import type { NextFunction, Request, Response } from "express";
import { parseAcceptLanguage } from "../locales";

export function detectLocale(req: Request, _res: Response, next: NextFunction) {
  req.locale = parseAcceptLanguage(req.headers["accept-language"]);
  next();
}
