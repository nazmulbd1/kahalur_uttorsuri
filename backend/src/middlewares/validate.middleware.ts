import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError";
import { DEFAULT_LOCALE, getMessages, type SupportedLocale } from "../locales";

export type SchemaOrFactory<T> =
  | ZodType<T>
  | ((locale: SupportedLocale) => ZodType<T>);

export function validateBody<T>(schemaOrFactory: SchemaOrFactory<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const locale = req.locale || DEFAULT_LOCALE;
    const schema =
      typeof schemaOrFactory === "function"
        ? schemaOrFactory(locale)
        : schemaOrFactory;

    const result = schema.safeParse(req.body);
    if (!result.success) {
      const m = getMessages(locale);
      const firstMsg =
        result.error.issues[0]?.message || m.common.validationError;
      return next(new AppError(firstMsg, 400, "VALIDATION_ERROR"));
    }
    req.body = result.data as any;
    next();
  };
}
