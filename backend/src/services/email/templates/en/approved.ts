import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailEn } from "./base";

export function buildApprovedEmailEn(name: string) {
  const safeName = escapeHtml(name);
  const loginUrl = `${env.CLIENT_URL}/login`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:21px;color:#0E9F5A;">Congratulations, ${safeName}!</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      We are delighted to inform you that your membership application with <strong>Kahalur Uttorsuri</strong> has been <strong>approved</strong>.
    </p>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#334155;">
      You can now log in to our website to view and update your member profile and request access to our real-time member group chat.
    </p>

    <div style="text-align:center;margin:26px 0;">
      <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background-color:#E11D1D;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:13px 28px;border-radius:12px;">
        Log In Now
      </a>
    </div>

    <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
      If the button does not work, open this link in your browser:<br/>
      <a href="${escapeHtml(loginUrl)}" style="color:#1F2A8A;word-break:break-all;">${escapeHtml(loginUrl)}</a>
    </p>
  `;

  return {
    subject: "Congratulations! Your Membership Is Approved - Kahalur Uttorsuri",
    html: renderBaseEmailEn({
      title: "Membership Approved",
      badgeText: "Membership Approved",
      badgeColor: "#0E9F5A",
      bodyHtml,
    }),
    text: `Congratulations ${name}! Your membership has been approved. Log in here: ${loginUrl}`,
  };
}
