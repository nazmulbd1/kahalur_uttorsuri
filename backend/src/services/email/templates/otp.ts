import { escapeHtml, renderBaseEmail } from "./base";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBn(val: string): string {
  return val.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function buildOtpEmailTemplate(name: string, otp: string) {
  const safeName = escapeHtml(name);
  const safeOtp = escapeHtml(otp);
  const otpBn = toBn(safeOtp);

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">আসসালামু আলাইকুম, ${safeName}</h2>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">
      <strong>আমরা কাহালুর উত্তরসূরী</strong> সংগঠনে সদস্য হওয়ার আবেদন করার জন্য ধন্যবাদ। আপনার ইমেইল ঠিকানা যাচাই করতে নিচের ৬ ডিজিটের ভেরিফিকেশন কোডটি ব্যবহার করুন:
    </p>

    <div style="margin:22px 0;padding:20px;background-color:#F7F8FC;border:2px dashed #1F2A8A;border-radius:14px;text-align:center;">
      <div style="font-size:12px;color:#64748B;margin-bottom:6px;">ভেরিফিকেশন কোড (OTP)</div>
      <div style="font-size:34px;font-weight:800;letter-spacing:8px;color:#1F2A8A;font-family:monospace;">
        ${safeOtp}
      </div>
      <div style="margin-top:6px;font-size:13px;color:#0E9F5A;font-weight:600;">
        (${otpBn})
      </div>
    </div>

    <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#E11D1D;font-weight:600;">
      এই কোডটি আগামী ১০ মিনিটের জন্য কার্যকর থাকবে এবং সর্বোচ্চ ৫ বার চেষ্টা করা যাবে।
    </p>
    <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
      নিরাপত্তার স্বার্থে কোডটি কারো সাথে শেয়ার করবেন না। আপনি যদি এই আবেদন না করে থাকেন, তবে অনুগ্রহ করে এই ইমেইলটি উপেক্ষা করুন।
    </p>
  `;

  return {
    subject: "ইমেইল যাচাইকরণ কোড (OTP) - আমরা কাহালুর উত্তরসূরী",
    html: renderBaseEmail({
      title: "ইমেইল যাচাইকরণ কোড",
      badgeText: "ইমেইল যাচাইকরণ",
      badgeColor: "#1F2A8A",
      bodyHtml,
    }),
    text: `আসসালামু আলাইকুম ${name}, আপনার ইমেইল যাচাইকরণ কোড (OTP): ${otp}। মেয়াদ ১০ মিনিট।`,
  };
}
