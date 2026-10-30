import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) {
    transporter = null;
    return null;
  }
  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

export type MailMessage = { to: string; subject: string; html: string; text: string; replyTo?: string };

/**
 * Send an email. Never throws: email failures are logged so they cannot break
 * the user action that triggered them. Without SMTP settings (local development)
 * the message is printed to the server console instead.
 */
export async function sendMail(msg: MailMessage): Promise<boolean> {
  const t = getTransporter();
  if (!t) {
    console.info(`[email:dev] To: ${msg.to}\nSubject: ${msg.subject}\n\n${msg.text}\n`);
    return false;
  }
  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM || "Event Koi <no-reply@localhost>",
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
      replyTo: msg.replyTo,
    });
    return true;
  } catch (err) {
    console.error("[email] send failed", { to: msg.to, subject: msg.subject, err });
    return false;
  }
}
