"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { answerQuestion, setQuestionArchived, setQuestionVisibility, updateInquiryStatus } from "@/server/services/engagement";
import { answerSchema, inquiryStatusSchema } from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { isObjectId, parseForm } from "./helpers";

async function organizer() {
  const user = await getCurrentUser();
  if (!user) throw new AppError("Your session has expired. Please sign in again.", "UNAUTHORIZED");
  if (user.role !== "organizer" && user.role !== "admin") throw new AppError("Organizer access required.", "FORBIDDEN");
  return user;
}

function idFrom(formData: FormData, key = "id") {
  const id = formData.get(key);
  if (!isObjectId(id)) throw new AppError("Item not found.", "NOT_FOUND");
  return id;
}

export async function answerQuestionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const id = idFrom(formData);
    const data = parseForm(answerSchema, formData);
    await answerQuestion(user, id, data.answer, data.isPublic);
    refresh();
    return { ok: true, message: "Answer sent." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function questionVisibilityAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    await setQuestionVisibility(user, idFrom(formData), formData.get("public") === "1");
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function archiveQuestionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    await setQuestionArchived(user, idFrom(formData), formData.get("archive") === "1");
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function inquiryStatusAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const { status } = parseForm(inquiryStatusSchema, formData);
    await updateInquiryStatus(user, idFrom(formData), status, formData.get("notify") === "on");
    refresh();
    return { ok: true, message: "Status updated." };
  } catch (err) {
    return toActionError(err);
  }
}
