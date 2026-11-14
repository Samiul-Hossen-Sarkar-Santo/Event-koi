"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { askQuestion, createInquiry, createReport, toggleFavorite } from "@/server/services/engagement";
import { enforceRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/request";
import { contactSchema, inquirySchema, questionSchema, reportSchema } from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { sendMail } from "@/server/email/mailer";
import { emails } from "@/server/email/templates";
import { publicSettings } from "@/server/env";
import { isObjectId, parseForm } from "./helpers";
import { getRequestLang } from "@/i18n/server";

export async function toggleFavoriteAction(_prev: ActionResult<{ saved: boolean }>, formData: FormData): Promise<ActionResult<{ saved: boolean }>> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Sign in to save events." };
    const eventId = formData.get("eventId");
    if (!isObjectId(eventId)) throw new AppError("Event not found.", "NOT_FOUND");
    await enforceRateLimit(`fav:user:${user.id}`, ...RATE_LIMITS.favoritePerUser);
    const saved = await toggleFavorite(user.id, eventId);
    refresh();
    return { ok: true, data: { saved }, message: saved ? "Saved to your list." : "Removed from your list." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function askQuestionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Sign in to ask the organizer a question." };
    const eventId = formData.get("eventId");
    if (!isObjectId(eventId)) throw new AppError("Event not found.", "NOT_FOUND");
    await enforceRateLimit(`question:user:${user.id}`, ...RATE_LIMITS.questionPerUser);
    const { question } = parseForm(questionSchema, formData);
    await askQuestion(user, eventId, question);
    return { ok: true, message: "Sent! The organizer will reply here and by email." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function sponsorInquiryAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const eventId = formData.get("eventId");
    if (!isObjectId(eventId)) throw new AppError("Event not found.", "NOT_FOUND");
    const ip = await getClientIp();
    await enforceRateLimit(`inquiry:ip:${ip}`, ...RATE_LIMITS.inquiryPerIp);
    const data = parseForm(inquirySchema, formData);
    await enforceRateLimit(`inquiry:event:${eventId}`, ...RATE_LIMITS.inquiryPerEvent, "This event has received a lot of inquiries today. Please try again tomorrow.");
    await createInquiry(eventId, { company: data.company, contactName: data.contactName, email: data.email, phone: data.phone, message: data.message, locale: await getRequestLang() });
    return { ok: true, message: "Thanks! Your inquiry was sent to the organizers. They will contact you by email." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function reportAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Sign in to report content." };
    const targetId = formData.get("targetId");
    const targetType = formData.get("targetType");
    if (!isObjectId(targetId) || (targetType !== "event" && targetType !== "user" && targetType !== "question")) {
      throw new AppError("Item not found.", "NOT_FOUND");
    }
    await enforceRateLimit(`report:user:${user.id}`, ...RATE_LIMITS.reportPerUser);
    const data = parseForm(reportSchema, formData);
    await createReport(user, { type: targetType, id: targetId }, data.reason, data.details);
    return { ok: true, message: "Thank you. Our moderators will review this report." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function contactAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const ip = await getClientIp();
    await enforceRateLimit(`contact:ip:${ip}`, ...RATE_LIMITS.contactPerIp);
    const data = parseForm(contactSchema, formData);
    const { contactEmail } = publicSettings();
    const sent = await sendMail(emails.contactForm(contactEmail, { name: data.name, email: data.email }, data.topic, data.message));
    if (!sent && process.env.NODE_ENV === "production") {
      return { ok: false, error: `We could not send your message right now. Please email us at ${contactEmail}.` };
    }
    return { ok: true, message: "Thanks for getting in touch. We usually reply within 2 working days." };
  } catch (err) {
    return toActionError(err);
  }
}
