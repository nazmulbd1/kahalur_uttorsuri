import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailBn } from "./base";

export function buildRejectedEmailBn(name: string, reason: string) {
  const safeName = escapeHtml(name);
  const safeReason = escapeHtml(reason);
  const contactUrl = `${env.CLIENT_URL}/contact`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">প্রিয় ${safeName},</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      <strong>আমরা কাহালুর উত্তরসূরী</strong> সংগঠনে আপনার সদস্যপদ আবেদনটি পর্যালোচনা করা হয়েছে। দুঃখজনকভাবে এই মুহূর্তে আপনার আবেদনটি অনুমোদন করা সম্ভব হয়নি।
    </p>

    <div style="margin:18px 0;padding:16px;background-color:#FEF2F2;border-left:4px solid #E11D1D;border-radius:10px;">
      <div style="font-size:12px;font-weight:700;color:#E11D1D;margin-bottom:4px;">প্রত্যাখ্যানের কারণ:</div>
      <div style="font-size:14px;line-height:1.6;color:#0F172A;">${safeReason}</div>
    </div>

    <p style="margin:0 0 22px;font-size:14px;line-height:1.7;color:#64748B;">
      এ বিষয়ে কোনো প্রশ্ন থাকলে বা সঠিক তথ্যসহ পুনরায় যোগাযোগ করতে চাইলে নিচের বাটনে ক্লিক করে আমাদের সাথে যোগাযোগ করতে পারেন।
    </p>

    <div style="text-align:center;margin:22px 0;">
      <a href="${escapeHtml(contactUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
        যোগাযোগ করুন
      </a>
    </div>
  `;

  return {
    subject: "সদস্যপদ আবেদনের আপডেট - আমরা কাহালুর উত্তরসূরী",
    html: renderBaseEmailBn({
      title: "আবেদন সংক্রান্ত তথ্য",
      badgeText: "আবেদন প্রত্যাখ্যাত",
      badgeColor: "#E11D1D",
      bodyHtml,
    }),
    text: `প্রিয় ${name}, আপনার সদস্যপদ আবেদনটি প্রত্যাখ্যাত হয়েছে। কারণ: ${reason}`,
  };
}
