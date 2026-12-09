import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailEn } from "./base";

export function buildRejectedEmailEn(name: string, reason: string) {
  const safeName = escapeHtml(name);
  const safeReason = escapeHtml(reason);
  const contactUrl = `${env.CLIENT_URL}/contact`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Dear ${safeName},</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      We have reviewed your membership application for <strong>Kahalur Uttorsuri</strong>. Unfortunately, we are unable to approve your application at this time.
    </p>

    <div style="margin:18px 0;padding:16px;background-color:#FEF2F2;border-left:4px solid #E11D1D;border-radius:10px;">
      <div style="font-size:12px;font-weight:700;color:#E11D1D;margin-bottom:4px;">Reason for Rejection:</div>
      <div style="font-size:14px;line-height:1.6;color:#0F172A;">${safeReason}</div>
    </div>

    <p style="margin:0 0 22px;font-size:14px;line-height:1.7;color:#64748B;">
      If you have any questions or would like to reach out with updated information, please contact us using the button below.
    </p>

    <div style="text-align:center;margin:22px 0;">
      <a href="${escapeHtml(contactUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
        Contact Us
      </a>
    </div>
  `;

  return {
    subject: "Membership Application Update - Kahalur Uttorsuri",
    html: renderBaseEmailEn({
      title: "Application Update",
      badgeText: "Application Rejected",
      badgeColor: "#E11D1D",
      bodyHtml,
    }),
    text: `Dear ${name}, your membership application was rejected. Reason: ${reason}`,
  };
}
