import "server-only";
import { publicSettings } from "../env";
import type { MailMessage } from "./mailer";
import { translate, type Vars } from "@/i18n/translate";
import type { Lang } from "@/i18n/config";
import { formatDateTime } from "@/lib/datetime";

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type Block = { kind: "p"; text: string } | { kind: "quote"; text: string } | { kind: "button"; label: string; url: string } | { kind: "small"; text: string };

function render(to: string, subject: string, heading: string, blocks: Block[], opts: { transactional?: boolean; lang?: Lang; essential?: boolean } = {}): MailMessage {
  const lang = opts.lang ?? "en";
  const tr = (text: string, vars?: Vars) => translate(lang, text, vars);
  const { appUrl, operatorName, operatorLocation } = publicSettings();
  const htmlBlocks = blocks
    .map((b) => {
      switch (b.kind) {
        case "p":
          return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1f2937">${escapeHtml(b.text).replace(/\n/g, "<br>")}</p>`;
        case "quote":
          return `<div style="margin:0 0 16px;padding:12px 16px;border-left:4px solid #f04e2e;background:#fff2ee;font-size:14px;line-height:1.6;color:#374151">${escapeHtml(b.text).replace(/\n/g, "<br>")}</div>`;
        case "button":
          return `<p style="margin:24px 0"><a href="${escapeHtml(b.url)}" style="display:inline-block;background:#0e1a16;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:999px;font-size:15px">${escapeHtml(b.label)}</a></p><p style="margin:0 0 16px;font-size:12px;color:#6b7280;word-break:break-all">${escapeHtml(tr("If the button does not work, open this link:"))} ${escapeHtml(b.url)}</p>`;
        case "small":
          return `<p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#6b7280">${escapeHtml(b.text)}</p>`;
      }
    })
    .join("");
  const footer = opts.transactional === false
    ? `${escapeHtml(tr("You can turn these emails off in your account settings:"))} <a href="${appUrl}/dashboard/settings" style="color:#6b7280">${appUrl}/dashboard/settings</a>`
    : escapeHtml(tr("You received this email because of activity on your Event Koi account."));
  const html = `<!doctype html><html lang="${lang}"><body style="margin:0;padding:24px;background:#f1f3ef;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#f04e2e;padding:20px 28px"><span style="color:#0e1a16;font-size:22px;font-weight:800;letter-spacing:-0.01em">Event Koi<span style="color:#ffffff">?!</span></span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 20px;font-size:20px;color:#0e1a16">${escapeHtml(heading)}</h1>${htmlBlocks}
</td></tr>
<tr><td style="padding:16px 28px;background:#f1f3ef;font-size:12px;color:#6b7280;line-height:1.5">${footer}<br>${escapeHtml(operatorName)}, ${escapeHtml(operatorLocation)} &middot; <a href="${appUrl}/privacy" style="color:#6b7280">${escapeHtml(tr("Privacy Policy"))}</a></td></tr>
</table></body></html>`;
  const text = [
    heading,
    "",
    ...blocks.map((b) => (b.kind === "button" ? `${b.label}: ${b.url}` : b.text)),
    "",
    `${operatorName}, ${operatorLocation}`,
    `${appUrl}/privacy`,
  ].join("\n");
  return { to, subject, html, text, essential: opts.essential ?? opts.transactional !== false };
}

const url = (p: string) => `${publicSettings().appUrl}${p}`;

type L = Lang;
const T = (lang: L, text: string, vars?: Vars) => translate(lang, text, vars);

export const emails = {
  verifyEmail: (to: string, name: string, token: string, lang: L = "en") =>
    render(to, T(lang, "Confirm your email for Event Koi"), T(lang, "Welcome, {name}!", { name }), [
      { kind: "p", text: T(lang, "Please confirm your email address to finish setting up your account.") },
      { kind: "button", label: T(lang, "Confirm email"), url: url(`/verify-email?token=${encodeURIComponent(token)}`) },
      { kind: "small", text: T(lang, "This link expires in 48 hours. If you did not create an account, you can ignore this email.") },
    ], { lang }),

  resetPassword: (to: string, token: string, lang: L = "en") =>
    render(to, T(lang, "Reset your Event Koi password"), T(lang, "Reset your password"), [
      { kind: "p", text: T(lang, "We received a request to reset the password for your account.") },
      { kind: "button", label: T(lang, "Choose a new password"), url: url(`/reset-password?token=${encodeURIComponent(token)}`) },
      { kind: "small", text: T(lang, "This link expires in 1 hour and can be used once. If you did not ask for this, ignore this email; your password stays the same.") },
    ], { lang }),

  passwordChanged: (to: string, lang: L = "en") =>
    render(to, T(lang, "Your Event Koi password was changed"), T(lang, "Your password was changed"), [
      { kind: "p", text: T(lang, "The password for your account was just changed and all other sessions were signed out.") },
      { kind: "small", text: T(lang, "If this was not you, reset your password right away at {link} and contact us.", { link: url("/forgot-password") }) },
    ], { lang }),

  newQuestion: (to: string, eventTitle: string, question: string, lang: L = "en") =>
    render(to, T(lang, "New question about {title}", { title: eventTitle }), T(lang, "You have a new question"), [
      { kind: "p", text: T(lang, "Someone asked about \u201c{title}\u201d:", { title: eventTitle }) },
      { kind: "quote", text: question },
      { kind: "button", label: T(lang, "Answer it"), url: url("/organizer/questions") },
    ], { lang, essential: false }),

  questionAnswered: (to: string, eventTitle: string, eventSlug: string, question: string, answer: string, lang: L = "en") =>
    render(to, T(lang, "Your question about {title} was answered", { title: eventTitle }), T(lang, "The organizer replied"), [
      { kind: "p", text: T(lang, "You asked:") },
      { kind: "quote", text: question },
      { kind: "p", text: T(lang, "Their answer:") },
      { kind: "quote", text: answer },
      { kind: "button", label: T(lang, "View event"), url: url(`/events/${eventSlug}`) },
    ], { lang, essential: false }),

  newInquiry: (to: string, eventTitle: string, company: string, lang: L = "en") =>
    render(to, T(lang, "Sponsorship inquiry for {title}", { title: eventTitle }), T(lang, "New sponsorship inquiry"), [
      { kind: "p", text: T(lang, "{company} is interested in sponsoring \u201c{title}\u201d.", { company, title: eventTitle }) },
      { kind: "button", label: T(lang, "View inquiry"), url: url("/organizer/inquiries") },
    ], { lang, essential: false }),

  inquiryStatus: (to: string, contactName: string, eventTitle: string, status: string, organizerEmail: string | null, lang: L = "en") =>
    render(to, T(lang, "Update on your sponsorship inquiry for {title}", { title: eventTitle }), T(lang, "Hi {name},", { name: contactName }), [
      { kind: "p", text: T(lang, "The organizers of \u201c{title}\u201d updated your sponsorship inquiry to: {status}.", { title: eventTitle, status: T(lang, status) }) },
      ...(organizerEmail ? [{ kind: "p" as const, text: T(lang, "You can reach them at {email}.", { email: organizerEmail }) }] : []),
      { kind: "small", text: T(lang, "Event Koi passes your inquiry to the event organizer. Sponsorship agreements are between you and the organizer.") },
    ], { lang, essential: false }),

  warning: (to: string, name: string, reason: string, lang: L = "en") =>
    render(to, T(lang, "A warning was added to your Event Koi account"), T(lang, "Hi {name},", { name }), [
      { kind: "p", text: T(lang, "Our moderators issued a warning on your account for the following reason:") },
      { kind: "quote", text: reason },
      { kind: "p", text: T(lang, "Please review our Community Guidelines. Repeated violations can lead to suspension.") },
      { kind: "button", label: T(lang, "Read the guidelines"), url: url("/guidelines") },
    ], { lang }),

  accountStatus: (to: string, name: string, status: "active" | "suspended" | "banned", reason: string, until: Date | null, lang: L = "en") => {
    if (status === "active") {
      return render(to, T(lang, "Your Event Koi account is active again"), T(lang, "Hi {name},", { name }), [
        { kind: "p", text: T(lang, "Your account has been restored. You can sign in again.") },
        { kind: "button", label: T(lang, "Sign in"), url: url("/login") },
      ], { lang });
    }
    const subject = status === "banned" ? T(lang, "Your Event Koi account was banned") : T(lang, "Your Event Koi account was suspended");
    const line =
      status === "banned"
        ? T(lang, "Your account was banned.")
        : until
          ? T(lang, "Your account was suspended until {date}.", { date: formatDateTime(until, lang) })
          : T(lang, "Your account was suspended.");
    return render(to, subject, T(lang, "Hi {name},", { name }), [
      { kind: "p", text: line },
      ...(reason ? [{ kind: "quote" as const, text: reason }] : []),
      { kind: "p", text: T(lang, "If you believe this was a mistake, you can submit an appeal.") },
      { kind: "button", label: T(lang, "Submit an appeal"), url: url("/appeal") },
    ], { lang });
  },

  appealDecision: (to: string, name: string, approved: boolean, response: string, lang: L = "en") =>
    render(to, approved ? T(lang, "Your appeal was approved") : T(lang, "Your appeal was reviewed"), T(lang, "Hi {name},", { name }), [
      { kind: "p", text: approved ? T(lang, "Your appeal was approved and your account has been restored.") : T(lang, "We reviewed your appeal and the decision stands.") },
      ...(response ? [{ kind: "quote" as const, text: response }] : []),
      ...(approved ? [{ kind: "button" as const, label: T(lang, "Sign in"), url: url("/login") }] : []),
    ], { lang }),

  announcement: (to: string, title: string, body: string, link: string | null, lang: L = "en") =>
    render(to, title, title, [{ kind: "p", text: body }, ...(link ? [{ kind: "button" as const, label: T(lang, "Open Event Koi"), url: url(link) }] : [])], {
      transactional: false,
      lang,
    }),

  contactForm: (to: string, from: { name: string; email: string }, topic: string, message: string) => ({
    ...render(to, `[Contact: ${topic}] from ${from.name}`, "New contact form message", [
      { kind: "p", text: `From: ${from.name} <${from.email}>` },
      { kind: "p", text: `Topic: ${topic}` },
      { kind: "quote", text: message },
    ]),
    replyTo: from.email,
  }),

  accountDeleted: (to: string, name: string, lang: L = "en") =>
    render(to, T(lang, "Your Event Koi account was deleted"), T(lang, "Goodbye, {name}", { name }), [
      { kind: "p", text: T(lang, "Your account and the personal data linked to it have been deleted, as you requested.") },
      { kind: "small", text: T(lang, "Some records may be kept for a limited time where the law requires it, as explained in our Privacy Policy.") },
    ], { lang }),
};
