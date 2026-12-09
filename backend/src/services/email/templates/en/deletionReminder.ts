import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailEn } from "./base";

export function buildDeletionReminderEmailEn(
  adminName: string,
  pendingCount: number,
  days: number
) {
  const safeName = escapeHtml(adminName);
  const adminUrl = `${env.CLIENT_URL}/admin/members`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Hello ${safeName},</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      There ${pendingCount === 1 ? "is" : "are"} currently <strong>${pendingCount}</strong> account deletion request${pendingCount === 1 ? "" : "s"} waiting for over <strong>${days} days</strong> in the admin panel.
    </p>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.7;color:#64748B;">
      Accounts are never deleted automatically. Please review and decide whether to restore or permanently delete them.
    </p>
    <div style="text-align:center;margin:22px 0;">
      <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
        Review Deletion Requests
      </a>
    </div>
  `;

  return {
    subject: `Reminder: ${pendingCount} Pending Account Deletion Request(s) - Kahalur Uttorsuri`,
    html: renderBaseEmailEn({
      title: "Pending Deletion Reminder",
      badgeText: "Admin Reminder",
      badgeColor: "#F59E0B",
      bodyHtml,
    }),
    text: `Hello ${adminName}, there are ${pendingCount} account deletion request(s) older than ${days} days awaiting review at ${adminUrl}.`,
  };
}
