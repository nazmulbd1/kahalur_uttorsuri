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

export async function sendMailSafe(opts: SendMailOptions): Promise<boolean> {
  try {
    if (env.BREVO_API_KEY) {
      const senderEmail = env.MAIL_FROM_EMAIL;
      if (!senderEmail) {
        console.error("[Email Error] MAIL_FROM_EMAIL সেট করা নেই");
        return false;
      }

      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          accept: "application/json",
          "api-key": env.BREVO_API_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          sender: {
            name: env.MAIL_FROM_NAME,
            email: senderEmail,
          },
          to: [{ email: opts.to }],
          subject: opts.subject,
          htmlContent: opts.html,
          ...(opts.text ? { textContent: opts.text } : {}),
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) {
        throw new Error(`Brevo API returned HTTP ${response.status}`);
      }
      return true;
    }

    const client = getTransporter();
    if (!client) {
      console.warn(
        `[Email] BREVO_API_KEY or Gmail SMTP credentials are not configured; email not sent (${opts.to})`
      );
      return false;
    }

    await client.sendMail({
      from: env.MAIL_FROM,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    return true;
  } catch (err) {
    console.error(
      `[Email Error] মেইল পাঠাতে ব্যর্থ (${opts.to}):`,
      err instanceof Error ? err.message : err
    );
    return false;
  }
}
