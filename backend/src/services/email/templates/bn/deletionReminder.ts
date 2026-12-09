import { env } from "../../../../config/env";
import { escapeHtml, renderBaseEmailBn } from "./base";

export function buildDeletionReminderEmailBn(
  adminName: string,
  pendingCount: number,
  days: number
) {
  const safeName = escapeHtml(adminName);
  const adminUrl = `${env.CLIENT_URL}/admin/members`;

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">প্রিয় ${safeName},</h2>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      অ্যাডমিন প্যানেলে <strong>${days} দিনের বেশি পুরনো</strong> মোট <strong>${pendingCount}টি</strong> অ্যাকাউন্ট ডিলিট অনুরোধ সিদ্ধান্তের অপেক্ষায় রয়েছে।
    </p>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.7;color:#64748B;">
      কোনো অ্যাকাউন্ট স্বয়ংক্রিয়ভাবে মুছে ফেলা হয় না। অনুগ্রহ করে অ্যাডমিন প্যানেলে গিয়ে অ্যাকাউন্টগুলো পুনরুদ্ধার বা স্থায়ীভাবে ডিলিট করার সিদ্ধান্ত নিন।
    </p>
    <div style="text-align:center;margin:22px 0;">
      <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background-color:#1F2A8A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:12px;">
        ডিলিট অনুরোধ পর্যালোচনা করুন
      </a>
    </div>
  `;

  return {
    subject: `রিমাইন্ডার: ${pendingCount}টি অ্যাকাউন্ট ডিলিট অনুরোধ অপেক্ষমান - আমরা কাহালুর উত্তরসূরী`,
    html: renderBaseEmailBn({
      title: "ডিলিট অনুরোধ রিমাইন্ডার",
      badgeText: "অ্যাডমিন রিমাইন্ডার",
      badgeColor: "#F59E0B",
      bodyHtml,
    }),
    text: `প্রিয় ${adminName}, ${days} দিনের বেশি পুরনো ${pendingCount}টি অ্যাকাউন্ট ডিলিট অনুরোধ অপেক্ষমান আছে: ${adminUrl}`,
  };
}
