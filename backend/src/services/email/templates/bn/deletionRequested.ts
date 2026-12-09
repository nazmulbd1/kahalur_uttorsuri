import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailBn } from "./base";

export function buildDeletionRequestedEmailBn(name: string) {
  const safeName = escapeHtml(name);
  const loginUrl = `${env.CLIENT_URL}/login`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">প্রিয় ${safeName},</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      <strong>আমরা কাহালুর উত্তরসূরী</strong>-তে আপনার অ্যাকাউন্ট ডিলিট করার অনুরোধ গ্রহণ করা হয়েছে। বর্তমানে আপনার অ্যাকাউন্টটি ডিলিট পেন্ডিং অবস্থায় রয়েছে এবং অ্যাডমিনের সিদ্ধান্তের অপেক্ষায় আছে।
    </p>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      অ্যাডমিন স্থায়ীভাবে ডিলিট করার আগে আপনি সিদ্ধান্ত পরিবর্তন করলে লগইন করে <strong>অ্যাকাউন্ট পুনরুদ্ধার</strong> অপশনে ক্লিক করে অ্যাকাউন্ট ফিরিয়ে আনতে পারবেন।
    </p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
        লগইন করে পুনরুদ্ধার করুন
      </a>
    </div>
  `;

  return {
    subject: "অ্যাকাউন্ট ডিলিট অনুরোধ গৃহীত হয়েছে - আমরা কাহালুর উত্তরসূরী",
    html: renderBaseEmailBn({
      title: "অ্যাকাউন্ট ডিলিট অনুরোধ",
      badgeText: "ডিলিট পেন্ডিং",
      badgeColor: "#E11D1D",
      bodyHtml,
    }),
    text: `প্রিয় ${name}, আপনার অ্যাকাউন্ট ডিলিটের অনুরোধ গৃহীত হয়েছে। পুনরুদ্ধার করতে চাইলে লগইন করুন: ${loginUrl}`,
  };
}
