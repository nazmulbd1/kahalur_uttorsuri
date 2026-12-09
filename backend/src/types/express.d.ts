import type { IUser } from "../models/User";
import type { SupportedLocale } from "../locales";

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      locale: SupportedLocale;
    }
  }
}

export {};
