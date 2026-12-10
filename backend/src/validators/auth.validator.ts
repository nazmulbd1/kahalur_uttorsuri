import { z } from "zod";
import { getMessages, type SupportedLocale } from "../locales";

export const bdPhoneRegex = /^(\+?880|0)1[3-9]\d{8}$/;

export function normalizeBdPhone(phone: string): string {
  const cleaned = phone.trim().replace(/[\s-]/g, "");
  if (cleaned.startsWith("+880")) return `0${cleaned.slice(4)}`;
  if (cleaned.startsWith("880")) return `0${cleaned.slice(3)}`;
  return cleaned;
}

/** জন্মতারিখ থেকে বয়স ১৮ বছর বা তার বেশি কি না */
export function isAtLeast18(value: string): boolean {
  const dob = new Date(value);
  if (Number.isNaN(dob.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 18;
}

export function createRegisterSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    name: z.string().trim().min(2, v.nameMin).max(120),
    fatherName: z.string().trim().min(2, v.fatherNameRequired).max(120),
    phone: z.string().trim().regex(bdPhoneRegex, v.phoneInvalid),
    email: z.string().trim().email(v.emailInvalid).toLowerCase(),
    dateOfBirth: z
      .string()
      .trim()
      .min(1, v.dobRequired)
      .refine((val) => isAtLeast18(val), v.minAge),
    bloodGroup: z.string().trim().min(1, v.bloodRequired),
    gender: z.string().trim().max(40).optional(),
    religion: z.string().trim().max(40).optional(),
    maritalStatus: z.string().trim().max(40).optional(),
    orgPosition: z.string().trim().max(80).optional(),
    profession: z.string().trim().optional(),
    occupation: z.string().trim().optional(),
    presentAddress: z.string().trim().min(3, v.presentAddressRequired),
    permanentAddress: z.string().trim().min(3, v.permanentAddressRequired),
    education: z.string().trim().min(2, v.educationRequired),
    motivation: z.string().trim().optional(),
    reason: z.string().trim().optional(),
    preferredLang: z.enum(["en", "bn"]).optional(),
    password: z.string().min(6, v.passwordMin).max(100, v.passwordMax),
  });
}

export function createLoginSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z
    .object({
      identifier: z.string().trim().min(2, v.identifierRequired).optional(),
      email: z.string().trim().optional(),
      phone: z.string().trim().optional(),
      password: z.string().min(6, v.passwordMin),
    })
    .refine((d) => Boolean(d.identifier || d.email || d.phone), {
      message: v.identifierRequired,
    });
}

export function createChangePasswordSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    currentPassword: z.string().min(6, v.currentPasswordRequired),
    newPassword: z.string().min(6, v.newPasswordMin).max(100, v.passwordMax),
  });
}

export function createUpdateProfileSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    name: z.string().trim().min(2, v.nameMin).max(120).optional(),
    email: z.string().trim().email(v.emailInvalid).toLowerCase().optional(),
    phone: z.string().trim().regex(bdPhoneRegex, v.phoneInvalid).optional(),
    fatherName: z.string().trim().optional(),
    dateOfBirth: z.string().trim().optional(),
    bloodGroup: z.string().trim().optional(),
    gender: z.string().trim().max(40).optional(),
    religion: z.string().trim().max(40).optional(),
    maritalStatus: z.string().trim().max(40).optional(),
    orgPosition: z.string().trim().max(80).optional(),
    profession: z.string().trim().optional(),
    occupation: z.string().trim().optional(),
    education: z.string().trim().optional(),
    presentAddress: z.string().trim().optional(),
    permanentAddress: z.string().trim().optional(),
    bio: z.string().trim().max(500, v.bioMax).optional(),
    preferredLang: z.enum(["en", "bn"]).optional(),
  });
}

export function createVerifyEmailSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    email: z.string().trim().email(v.emailInvalid).toLowerCase(),
    otp: z.string().trim().regex(/^\d{6}$/, v.otpInvalid),
  });
}

export function createResendOtpSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    email: z.string().trim().email(v.emailInvalid).toLowerCase(),
  });
}

export function createForgotPasswordSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    email: z.string().trim().email(v.emailInvalid).toLowerCase(),
  });
}

export function createResetPasswordSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    email: z.string().trim().email(v.emailInvalid).toLowerCase(),
    otp: z.string().trim().regex(/^\d{6}$/, v.otpInvalid),
    newPassword: z.string().min(6, v.newPasswordMin).max(100, v.passwordMax),
  });
}

export function createDeleteAccountSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    password: z.string().min(1, v.currentPasswordRequired),
    confirmText: z.literal("DELETE", { message: v.deleteConfirmRequired }),
    reason: z.string().trim().max(500, v.deleteReasonMax).optional(),
  });
}
