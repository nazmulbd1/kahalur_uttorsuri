import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailEn } from "./base";

export function buildDeletionRequestedEmailEn(name: string) {
  const safeName = escapeHtml(name);
  const loginUrl = `${env.CLIENT_URL}/login`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Dear ${safeName},</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      We have received your request to delete your <strong>Kahalur Uttorsuri</strong> account. Your account is currently marked as pending deletion and awaiting administrator review.
    </p>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      If you changed your mind before an administrator permanently deletes the account, you can log in and click <strong>Restore Account</strong> to recover access.
    </p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
        Log In to Restore Account
      </a>
    </div>
  `;

  return {
    subject: "Account Deletion Request Received - Kahalur Uttorsuri",
    html: renderBaseEmailEn({
      title: "Account Deletion Request",
      badgeText: "Deletion Pending",
      badgeColor: "#E11D1D",
      bodyHtml,
    }),
    text: `Dear ${name}, we received your account deletion request. Log in at ${loginUrl} if you wish to restore your account before permanent deletion.`,
  };
}
