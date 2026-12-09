import { env } from "../../../config/env";
import { escapeHtml, renderBaseEmail } from "./base";

export type ChatNoticeType = "approved" | "removed" | "readded";

export function buildChatStatusEmailTemplate(name: string, type: ChatNoticeType) {
  const safeName = escapeHtml(name);
  const chatUrl = `${env.CLIENT_URL}/chat`;

  const isRemoved = type === "removed";
  const badgeColor = isRemoved ? "#E11D1D" : "#0E9F5A";
  const badgeText = isRemoved
    ? "গ্রুপ চ্যাট আপডেট"
    : type === "readded"
    ? "পুনরায় চ্যাটে যুক্ত"
    : "গ্রুপ চ্যাট অনুমোদিত";

  const messageHtml = isRemoved
    ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
         অ্যাডমিন কর্তৃক আপনাকে <strong>আমরা কাহালুর উত্তরসূরী</strong> সংগঠনের গ্রুপ চ্যাট থেকে সরানো হয়েছে। বিস্তারিত জানতে অ্যাডমিনের সাথে যোগাযোগ করুন।
       </p>`
    : `<p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">
         আপনাকে <strong>আমরা কাহালুর উত্তরসূরী</strong> সংগঠনের রিয়েলটাইম গ্রুপ চ্যাটে যুক্ত করা হয়েছে। এখন আপনি সদস্যদের সাথে সরাসরি আলোচনায় অংশ নিতে পারবেন।
       </p>
       <div style="text-align:center;margin:22px 0;">
         <a href="${escapeHtml(chatUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
           গ্রুপ চ্যাটে প্রবেশ করুন
         </a>
       </div>`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">প্রিয় ${safeName},</h2>
    ${messageHtml}
  `;

  return {
    subject: isRemoved
      ? "গ্রুপ চ্যাট অ্যাক্সেস আপডেট - আমরা কাহালুর উত্তরসূরী"
      : "গ্রুপ চ্যাটে আপনার অ্যাক্সেস অনুমোদিত হয়েছে - আমরা কাহালুর উত্তরসূরী",
    html: renderBaseEmail({
      title: "গ্রুপ চ্যাট বিজ্ঞপ্তি",
      badgeText,
      badgeColor,
      bodyHtml,
    }),
    text: isRemoved
      ? `প্রিয় ${name}, আপনাকে গ্রুপ চ্যাট থেকে সরানো হয়েছে।`
      : `প্রিয় ${name}, আপনাকে গ্রুপ চ্যাটে যুক্ত করা হয়েছে। চ্যাট: ${chatUrl}`,
  };
}
