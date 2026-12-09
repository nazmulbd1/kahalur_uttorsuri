import { z } from "zod";
import { getMessages, type SupportedLocale } from "../locales";

export function createContactSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    name: z.string().trim().min(2, v.nameMin).max(120),
    email: z.string().trim().email(v.emailInvalid),
    phone: z.string().trim().optional().default(""),
    subject: z.string().trim().min(2, v.contactSubjectRequired).max(200),
    message: z.string().trim().min(10, v.contactMessageMin).max(2000),
  });
}
