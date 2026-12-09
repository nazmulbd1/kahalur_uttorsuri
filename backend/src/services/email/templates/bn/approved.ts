import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailBn } from "./base";

export function buildApprovedEmailBn(name: string) {
  const safeName = escapeHtml(name);
  const loginUrl = `${env.CLIENT_URL}/login`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:21px;color:#0E9F5A;">অভিনন্দন, ${safeName}!</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      আনন্দের সাথে জানাচ্ছি যে, <strong>আমরা কাহালুর উত্তরসূরী</strong> সংগঠনে আপনার সদস্যপদ আবেদনটি <strong>অনুমোদিত হয়েছে</strong>।
    </p>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#334155;">
      এখন আপনি ওয়েবসাইটে লগইন করে আপনার সদস্য প্রোফাইল দেখতে, তথ্য আপডেট করতে এবং সদস্যদের রিয়েলটাইম গ্রুপ চ্যাটে যুক্ত হওয়ার অনুরোধ পাঠাতে পারবেন।
    </p>

    <div style="text-align:center;margin:26px 0;">
      <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background-color:#E11D1D;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:13px 28px;border-radius:12px;">
        এখনই লগইন করুন
      </a>
    </div>

    <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
      বাটন কাজ না করলে নিচের লিংকটি ব্রাউজারে খুলুন:<br/>
      <a href="${escapeHtml(loginUrl)}" style="color:#1F2A8A;word-break:break-all;">${escapeHtml(loginUrl)}</a>
    </p>
  `;

  return {
    subject: "অভিনন্দন! আপনার সদস্যপদ অনুমোদিত হয়েছে - আমরা কাহালুর উত্তরসূরী",
    html: renderBaseEmailBn({
      title: "সদস্যপদ অনুমোদিত",
      badgeText: "সদস্যপদ অনুমোদিত",
      badgeColor: "#0E9F5A",
      bodyHtml,
    }),
    text: `অভিনন্দন ${name}! আপনার সদস্যপদ অনুমোদিত হয়েছে। লগইন করুন: ${loginUrl}`,
  };
}
