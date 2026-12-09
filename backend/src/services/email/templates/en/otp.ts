import { escapeHtml, renderBaseEmailEn } from "./base";

export function buildOtpEmailEn(name: string, otp: string) {
  const safeName = escapeHtml(name);
  const safeOtp = escapeHtml(otp);

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Assalamu Alaikum, ${safeName}</h2>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">
      Thank you for applying to join <strong>Kahalur Uttorsuri</strong>. Please use the 6-digit verification code below to verify your email address:
    </p>

    <div style="margin:22px 0;padding:20px;background-color:#F7F8FC;border:2px dashed #1F2A8A;border-radius:14px;text-align:center;">
      <div style="font-size:12px;color:#64748B;margin-bottom:6px;">Verification Code (OTP)</div>
      <div style="font-size:34px;font-weight:800;letter-spacing:8px;color:#1F2A8A;font-family:monospace;">
        ${safeOtp}
      </div>
    </div>

    <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#E11D1D;font-weight:600;">
      This code is valid for 10 minutes and can be tried up to 5 times.
    </p>
    <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
      For your security, please do not share this code with anyone. If you did not submit this application, you may ignore this email.
    </p>
  `;

  return {
    subject: "Email Verification Code (OTP) - Kahalur Uttorsuri",
    html: renderBaseEmailEn({
      title: "Email Verification Code",
      badgeText: "Email Verification",
      badgeColor: "#1F2A8A",
      bodyHtml,
    }),
    text: `Assalamu Alaikum ${name}, your email verification code (OTP) is: ${otp}. Valid for 10 minutes.`,
  };
}
