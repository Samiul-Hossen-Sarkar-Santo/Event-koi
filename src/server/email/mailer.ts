import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { hitRateLimit } from "../security/rate-limit";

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

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /**
   * Account emails (confirm address, reset password, moderation notices) are essential.
   * Activity emails (new question, inquiry, announcement) are not: once most of the day's
   * sending allowance is used they are skipped, so a burst of activity, or someone
   * abusing a form, cannot stop people from resetting their password. The same
   * information is always in the in-app notifications.
   */
  essential?: boolean;
};

/** Share of EMAIL_DAILY_LIMIT that activity emails may use; the rest is kept for account emails. */
const ACTIVITY_SHARE = 0.75;

async function activityAllowanceLeft(): Promise<boolean> {
  const limit = Number(process.env.EMAIL_DAILY_LIMIT ?? 300);
  if (!Number.isFinite(limit) || limit <= 0) return true; // 0 switches the guard off
  try {
    return (await hitRateLimit("email:day", Math.floor(limit * ACTIVITY_SHARE), 24 * 60 * 60)).ok;
  } catch {
    return true;
  }
}

async function countEssential() {
  try {
    await hitRateLimit("email:day", Number.MAX_SAFE_INTEGER, 24 * 60 * 60);
  } catch {
    /* counting is best-effort */
  }
}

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
  if (msg.essential === false) {
    if (!(await activityAllowanceLeft())) {
      console.warn("[email] skipped (daily allowance for activity emails used up)", { subject: msg.subject });
      return false;
    }
  } else {
    await countEssential();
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
