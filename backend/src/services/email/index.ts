import { sendMailSafe } from "./mailer";
import { buildOtpEmailEn } from "./templates/en/otp";
import { buildOtpEmailBn } from "./templates/bn/otp";
import { buildResetPasswordEmailEn } from "./templates/en/resetPassword";
import { buildResetPasswordEmailBn } from "./templates/bn/resetPassword";
import { buildApprovedEmailEn } from "./templates/en/approved";
import { buildApprovedEmailBn } from "./templates/bn/approved";
import { buildRejectedEmailEn } from "./templates/en/rejected";
import { buildRejectedEmailBn } from "./templates/bn/rejected";
import { buildChatStatusEmailEn } from "./templates/en/chatStatus";
import { buildChatStatusEmailBn } from "./templates/bn/chatStatus";
import { buildDeletionRequestedEmailEn } from "./templates/en/deletionRequested";
import { buildDeletionRequestedEmailBn } from "./templates/bn/deletionRequested";
import { buildDeletionReminderEmailEn } from "./templates/en/deletionReminder";
import { buildDeletionReminderEmailBn } from "./templates/bn/deletionReminder";
import type { ChatNoticeType } from "./templates/chatStatus";
import type { SupportedLocale } from "../../locales";

export async function sendOtpEmail(
  to: string,
  name: string,
  otp: string,
  lang: SupportedLocale = "en"
) {
  const tpl = lang === "bn" ? buildOtpEmailBn(name, otp) : buildOtpEmailEn(name, otp);
  return sendMailSafe({ to, ...tpl });
}

export async function sendPasswordResetOtpEmail(
  to: string,
  name: string,
  otp: string,
  lang: SupportedLocale = "en"
) {
  const tpl =
    lang === "bn"
      ? buildResetPasswordEmailBn(name, otp)
      : buildResetPasswordEmailEn(name, otp);
  return sendMailSafe({ to, ...tpl });
}

export async function sendApprovedEmail(
  to: string,
  name: string,
  lang: SupportedLocale = "en"
) {
  const tpl =
    lang === "bn" ? buildApprovedEmailBn(name) : buildApprovedEmailEn(name);
  return sendMailSafe({ to, ...tpl });
}

export async function sendRejectedEmail(
  to: string,
  name: string,
  reason: string,
  lang: SupportedLocale = "en"
) {
  const tpl =
    lang === "bn"
      ? buildRejectedEmailBn(name, reason)
      : buildRejectedEmailEn(name, reason);
  return sendMailSafe({ to, ...tpl });
}

export async function sendChatStatusEmail(
  to: string,
  name: string,
  type: ChatNoticeType,
  lang: SupportedLocale = "en"
) {
  const tpl =
    lang === "bn"
      ? buildChatStatusEmailBn(name, type)
      : buildChatStatusEmailEn(name, type);
  return sendMailSafe({ to, ...tpl });
}

export async function sendDeletionRequestedEmail(
  to: string,
  name: string,
  lang: SupportedLocale = "en"
) {
  const tpl =
    lang === "bn"
      ? buildDeletionRequestedEmailBn(name)
      : buildDeletionRequestedEmailEn(name);
  return sendMailSafe({ to, ...tpl });
}

export async function sendDeletionReminderEmail(
  to: string,
  adminName: string,
  pendingCount: number,
  days: number,
  lang: SupportedLocale = "en"
) {
  const tpl =
    lang === "bn"
      ? buildDeletionReminderEmailBn(adminName, pendingCount, days)
      : buildDeletionReminderEmailEn(adminName, pendingCount, days);
  return sendMailSafe({ to, ...tpl });
}
