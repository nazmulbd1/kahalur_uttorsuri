import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailEn } from "./base";
import type { ChatNoticeType } from "../chatStatus";

export function buildChatStatusEmailEn(name: string, type: ChatNoticeType) {
  const safeName = escapeHtml(name);
  const chatUrl = `${env.CLIENT_URL}/chat`;

  const isRemoved = type === "removed";
  const badgeColor = isRemoved ? "#E11D1D" : "#0E9F5A";
  const badgeText = isRemoved
    ? "Group Chat Update"
    : type === "readded"
    ? "Re-added to Chat"
    : "Group Chat Approved";

  const messageHtml = isRemoved
    ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
         An administrator has removed you from the <strong>Kahalur Uttorsuri</strong> group chat. Please contact an administrator for details.
       </p>`
    : `<p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">
         You have been added to the real-time group chat of <strong>Kahalur Uttorsuri</strong>. You can now join discussions directly with other members.
       </p>
       <div style="text-align:center;margin:22px 0;">
         <a href="${escapeHtml(chatUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
           Open Group Chat
         </a>
       </div>`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Dear ${safeName},</h2>
    ${messageHtml}
  `;

  return {
    subject: isRemoved
      ? "Group Chat Access Update - Kahalur Uttorsuri"
      : "Your Group Chat Access Is Approved - Kahalur Uttorsuri",
    html: renderBaseEmailEn({
      title: "Group Chat Notification",
      badgeText,
      badgeColor,
      bodyHtml,
    }),
    text: isRemoved
      ? `Dear ${name}, you have been removed from the group chat.`
      : `Dear ${name}, you have been added to the group chat: ${chatUrl}`,
  };
}
