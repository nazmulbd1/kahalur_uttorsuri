import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../../config/env";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.MAIL_USER || !env.MAIL_APP_PASSWORD) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: env.MAIL_USER,
        pass: env.MAIL_APP_PASSWORD,
      },
    });
  }
  return transporter;
}

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * নিরাপদ মেইল সেন্ডার: মেইল পাঠাতে ব্যর্থ হলেও কখনো অ্যাপ ক্র্যাশ করবে না,
 * শুধুমাত্র এরর লগ করবে (OTP কখনো লগ করবে না)।
 */
export async function sendMailSafe(opts: SendMailOptions): Promise<boolean> {
  const client = getTransporter();
  if (!client) {
    console.warn(
      `[Email] MAIL_USER বা MAIL_APP_PASSWORD সেট করা নেই — মেইল পাঠানো যায়নি (${opts.to})`
    );
    return false;
  }

  try {
    await client.sendMail({
      from: env.MAIL_FROM,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    return true;
  } catch (err: any) {
    console.error(
      `[Email Error] মেইল পাঠাতে ব্যর্থ (${opts.to}):`,
      err?.message || err
    );
    return false;
  }
}
