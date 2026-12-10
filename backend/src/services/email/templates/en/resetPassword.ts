import { escapeHtml, renderBaseEmailEn } from "./base";

export function buildResetPasswordEmailEn(name: string, otp: string) {
  const safeName = escapeHtml(name);
  const safeOtp = escapeHtml(otp);

  const bodyHtml = `
    <h2 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Assalamu Alaikum, ${safeName}</h2>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">
      We received a request to reset your password on <strong>Kahalur Uttorsuri</strong>. Use the 6-digit reset code below to set a new password:
    </p>

    <div style="margin:22px 0;padding:20px;background-color:#F7F8FC;border:2px dashed #E11D1D;border-radius:14px;text-align:center;">
      <div style="font-size:12px;color:#64748B;margin-bottom:6px;">Password Reset Code (OTP)</div>
      <div style="font-size:34px;font-weight:800;letter-spacing:8px;color:#E11D1D;font-family:monospace;">
        ${safeOtp}
      </div>
    </div>

    <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#E11D1D;font-weight:600;">
      This code is valid for 3 minutes and can be tried up to 5 times.
    </p>
    <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
      If you did not request a password reset, please ignore this email—your account remains safe.
    </p>
  `;

  return {
    subject: "Password Reset Code (OTP) - Kahalur Uttorsuri",
    html: renderBaseEmailEn({
      title: "Password Reset Code",
      badgeText: "Reset Password",
      badgeColor: "#E11D1D",
      bodyHtml,
    }),
    text: `Assalamu Alaikum ${name}, your password reset code is: ${otp}. Valid for 3 minutes.`,
  };
}
