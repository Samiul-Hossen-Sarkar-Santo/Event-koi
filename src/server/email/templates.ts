import "server-only";
import { siteConfig } from "@/config/site";
import { publicSettings } from "../env";
import type { MailMessage } from "./mailer";

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type Block = { kind: "p"; text: string } | { kind: "quote"; text: string } | { kind: "button"; label: string; url: string } | { kind: "small"; text: string };

function render(to: string, subject: string, heading: string, blocks: Block[], opts: { transactional?: boolean } = {}): MailMessage {
  const { appUrl, operatorName, operatorLocation } = publicSettings();
  const htmlBlocks = blocks
    .map((b) => {
      switch (b.kind) {
        case "p":
          return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1f2937">${escapeHtml(b.text).replace(/\n/g, "<br>")}</p>`;
        case "quote":
          return `<div style="margin:0 0 16px;padding:12px 16px;border-left:3px solid #f97316;background:#fff7ed;font-size:14px;line-height:1.6;color:#374151">${escapeHtml(b.text).replace(/\n/g, "<br>")}</div>`;
        case "button":
          return `<p style="margin:24px 0"><a href="${escapeHtml(b.url)}" style="display:inline-block;background:#ea580c;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:8px;font-size:15px">${escapeHtml(b.label)}</a></p><p style="margin:0 0 16px;font-size:12px;color:#6b7280;word-break:break-all">If the button does not work, open this link: ${escapeHtml(b.url)}</p>`;
        case "small":
          return `<p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#6b7280">${escapeHtml(b.text)}</p>`;
      }
    })
    .join("");
  const footer = opts.transactional === false
    ? `You can turn these emails off in your <a href="${appUrl}/dashboard/settings" style="color:#6b7280">account settings</a>.`
    : "You received this email because of activity on your Event Koi account.";
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f3f4f6;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#111827;padding:20px 28px"><span style="color:#ffffff;font-size:20px;font-weight:700">${escapeHtml(siteConfig.name)}</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 20px;font-size:20px;color:#111827">${escapeHtml(heading)}</h1>${htmlBlocks}
</td></tr>
<tr><td style="padding:16px 28px;background:#f9fafb;font-size:12px;color:#6b7280;line-height:1.5">${footer}<br>${escapeHtml(operatorName)}, ${escapeHtml(operatorLocation)} &middot; <a href="${appUrl}/privacy" style="color:#6b7280">Privacy Policy</a></td></tr>
</table></body></html>`;
  const text = [
    heading,
    "",
    ...blocks.map((b) => (b.kind === "button" ? `${b.label}: ${b.url}` : b.text)),
    "",
    `${operatorName}, ${operatorLocation}`,
    `${appUrl}/privacy`,
  ].join("\n");
  return { to, subject, html, text };
}

const url = (p: string) => `${publicSettings().appUrl}${p}`;

export const emails = {
  verifyEmail: (to: string, name: string, token: string) =>
    render(to, "Confirm your email for Event Koi", `Welcome, ${name}!`, [
      { kind: "p", text: "Please confirm your email address to finish setting up your account." },
      { kind: "button", label: "Confirm email", url: url(`/verify-email?token=${encodeURIComponent(token)}`) },
      { kind: "small", text: "This link expires in 48 hours. If you did not create an account, you can ignore this email." },
    ]),

  resetPassword: (to: string, token: string) =>
    render(to, "Reset your Event Koi password", "Reset your password", [
      { kind: "p", text: "We received a request to reset the password for your account." },
      { kind: "button", label: "Choose a new password", url: url(`/reset-password?token=${encodeURIComponent(token)}`) },
      { kind: "small", text: "This link expires in 1 hour and can be used once. If you did not ask for this, ignore this email; your password stays the same." },
    ]),

  passwordChanged: (to: string) =>
    render(to, "Your Event Koi password was changed", "Your password was changed", [
      { kind: "p", text: "The password for your account was just changed and all other sessions were signed out." },
      { kind: "small", text: `If this was not you, reset your password right away at ${url("/forgot-password")} and contact us.` },
    ]),

  newQuestion: (to: string, eventTitle: string, question: string) =>
    render(to, `New question about ${eventTitle}`, "You have a new question", [
      { kind: "p", text: `Someone asked about "${eventTitle}":` },
      { kind: "quote", text: question },
      { kind: "button", label: "Answer it", url: url("/organizer/questions") },
    ]),

  questionAnswered: (to: string, eventTitle: string, eventSlug: string, question: string, answer: string) =>
    render(to, `Your question about ${eventTitle} was answered`, "The organizer replied", [
      { kind: "p", text: "You asked:" },
      { kind: "quote", text: question },
      { kind: "p", text: "Their answer:" },
      { kind: "quote", text: answer },
      { kind: "button", label: "View event", url: url(`/events/${eventSlug}`) },
    ]),

  newInquiry: (to: string, eventTitle: string, company: string) =>
    render(to, `Sponsorship inquiry for ${eventTitle}`, "New sponsorship inquiry", [
      { kind: "p", text: `${company} is interested in sponsoring "${eventTitle}".` },
      { kind: "button", label: "View inquiry", url: url("/organizer/inquiries") },
    ]),

  inquiryStatus: (to: string, contactName: string, eventTitle: string, status: string, organizerEmail: string | null) =>
    render(to, `Update on your sponsorship inquiry for ${eventTitle}`, `Hi ${contactName},`, [
      { kind: "p", text: `The organizers of "${eventTitle}" updated your sponsorship inquiry to: ${status}.` },
      ...(organizerEmail ? [{ kind: "p" as const, text: `You can reach them at ${organizerEmail}.` }] : []),
      { kind: "small", text: "Event Koi passes your inquiry to the event organizer. Sponsorship agreements are between you and the organizer." },
    ]),

  warning: (to: string, name: string, reason: string) =>
    render(to, "A warning was added to your Event Koi account", `Hi ${name},`, [
      { kind: "p", text: "Our moderators issued a warning on your account for the following reason:" },
      { kind: "quote", text: reason },
      { kind: "p", text: "Please review our Community Guidelines. Repeated violations can lead to suspension." },
      { kind: "button", label: "Read the guidelines", url: url("/guidelines") },
    ]),

  accountStatus: (to: string, name: string, status: "active" | "suspended" | "banned", reason: string, until: Date | null) => {
    if (status === "active") {
      return render(to, "Your Event Koi account is active again", `Hi ${name},`, [
        { kind: "p", text: "Your account has been restored. You can sign in again." },
        { kind: "button", label: "Sign in", url: url("/login") },
      ]);
    }
    const label = status === "banned" ? "banned" : "suspended";
    return render(to, `Your Event Koi account was ${label}`, `Hi ${name},`, [
      { kind: "p", text: `Your account was ${label}${until ? ` until ${until.toUTCString()}` : ""}.` },
      ...(reason ? [{ kind: "quote" as const, text: reason }] : []),
      { kind: "p", text: "If you believe this was a mistake, you can submit an appeal." },
      { kind: "button", label: "Submit an appeal", url: url("/appeal") },
    ]);
  },

  appealDecision: (to: string, name: string, approved: boolean, response: string) =>
    render(to, `Your appeal was ${approved ? "approved" : "reviewed"}`, `Hi ${name},`, [
      { kind: "p", text: approved ? "Your appeal was approved and your account has been restored." : "We reviewed your appeal and the decision stands." },
      ...(response ? [{ kind: "quote" as const, text: response }] : []),
      ...(approved ? [{ kind: "button" as const, label: "Sign in", url: url("/login") }] : []),
    ]),

  announcement: (to: string, title: string, body: string, link: string | null) =>
    render(
      to,
      title,
      title,
      [{ kind: "p", text: body }, ...(link ? [{ kind: "button" as const, label: "Open Event Koi", url: url(link) }] : [])],
      { transactional: false },
    ),

  contactForm: (to: string, from: { name: string; email: string }, topic: string, message: string) => ({
    ...render(to, `[Contact: ${topic}] from ${from.name}`, "New contact form message", [
      { kind: "p", text: `From: ${from.name} <${from.email}>` },
      { kind: "p", text: `Topic: ${topic}` },
      { kind: "quote", text: message },
    ]),
    replyTo: from.email,
  }),

  accountDeleted: (to: string, name: string) =>
    render(to, "Your Event Koi account was deleted", `Goodbye, ${name}`, [
      { kind: "p", text: "Your account and the personal data linked to it have been deleted, as you requested." },
      { kind: "small", text: "Some records may be kept for a limited time where the law requires it, as explained in our Privacy Policy." },
    ]),
};
