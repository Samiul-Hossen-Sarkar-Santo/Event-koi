"use client";

import { useState } from "react";
import { cancelRemovalAction, requestRemovalAction, suggestCategoryAction } from "@/actions/events";
import { answerQuestionAction, archiveQuestionAction, inquiryStatusAction, questionVisibilityAction } from "@/actions/organizer";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/field";
import { controlClass } from "@/components/ui/styles";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABELS, UNPUBLISH_WINDOW_MS, type InquiryStatus, type RemovalKind } from "@/lib/constants";
import { canUnpublishFreely } from "@/lib/event-rules";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { formatDateTime } from "@/lib/datetime";

export function SuggestCategoryForm() {
  return (
    <ActionForm action={suggestCategoryAction} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end" resetOnSuccess>
      <TextField label="Category name" name="name" required maxLength={60} />
      <TextField label="Short description" name="description" optional maxLength={200} />
      <SubmitButton variant="outline" pendingText="Sending…">
        Suggest
      </SubmitButton>
    </ActionForm>
  );
}

/**
 * Organizers cannot delete events, or unpublish them after the first 24 hours, on their
 * own. They send a request with a reason and an admin decides. Until then they can cancel it.
 */
export function RemovalRequestForm({
  id,
  title,
  status,
  publishedAt,
  request,
}: {
  id: string;
  title: string;
  status: "draft" | "published" | "suspended";
  publishedAt: string | null;
  request: { kind: RemovalKind; reason: string; at: string } | null;
}) {
  const { t, lang } = useT();
  const [kind, setKind] = useState<RemovalKind>("unpublish");
  if (request) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <p className="font-semibold text-amber-900">{request.kind === "delete" ? t("Deletion requested") : t("Unpublishing requested")}</p>
        <p className="mt-1 text-sm text-amber-900">{t("You sent this request on {date}. The event stays as it is until an admin decides, and you will get a notification.", { date: formatDateTime(request.at, lang) })}</p>
        {request.reason && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">“{request.reason}”</p>}
        <ActionForm action={cancelRemovalAction} className="mt-3">
          <input type="hidden" name="id" value={id} />
          <SubmitButton variant="outline" size="sm" pendingText="Cancelling…">
            Cancel request
          </SubmitButton>
        </ActionForm>
      </div>
    );
  }
  const live = status === "published";
  const needsAdminToUnpublish = live && !canUnpublishFreely(publishedAt);
  const effectiveKind: RemovalKind = needsAdminToUnpublish ? kind : "delete";
  const [before, after] = t("If an admin approves, {title} and its questions, sponsorship inquiries and saves are removed for good.").split("{title}");
  return (
    <details className="rounded-xl border border-red-200 bg-red-50/50 p-5">
      <summary className="cursor-pointer font-semibold text-red-700">{needsAdminToUnpublish ? t("Unpublish or delete this event") : t("Request deletion")}</summary>
      <div className="mt-2 space-y-2 text-sm text-slate-700">
        {needsAdminToUnpublish ? (
          <p>{t("This event has been live for more than 24 hours. People may already have registered or paid, so an admin reviews requests to take it down. You can still edit its details.")}</p>
        ) : live && publishedAt ? (
          <p>{t("You can unpublish it yourself until {date} with the button above. After that, unpublishing needs an admin too.", { date: formatDateTime(new Date(new Date(publishedAt).getTime() + UNPUBLISH_WINDOW_MS), lang) })}</p>
        ) : null}
        {effectiveKind === "delete" && (
          <p>
            {before}
            <strong>{title}</strong>
            {after}
          </p>
        )}
      </div>
      <ActionForm action={requestRemovalAction} className="mt-3 space-y-3">
        <input type="hidden" name="id" value={id} />
        {needsAdminToUnpublish ? (
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">{t("What should happen?")}</legend>
            {(
              [
                { value: "unpublish", label: t("Unpublish (keep as a draft)") },
                { value: "delete", label: t("Delete for good") },
              ] as const
            ).map((o) => (
              <label key={o.value} className={cn("cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium", kind === o.value ? "border-red-400 bg-surface text-red-800" : "border-line text-slate-700")}>
                <input type="radio" name="kind" value={o.value} checked={kind === o.value} onChange={() => setKind(o.value)} className="sr-only" />
                {o.label}
              </label>
            ))}
          </fieldset>
        ) : (
          <input type="hidden" name="kind" value="delete" />
        )}
        <TextAreaField label="Why?" name="reason" rows={3} required minLength={10} maxLength={1000} hint="For example: the event was cancelled, or it was posted twice." />
        <SubmitButton variant="danger" pendingText="Sending…">
          Send request
        </SubmitButton>
      </ActionForm>
    </details>
  );
}

export function AnswerForm({ id, answer, isPublic }: { id: string; answer: string; isPublic: boolean }) {
  return (
    <ActionForm action={answerQuestionAction} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <TextAreaField label={answer ? "Edit your answer" : "Your answer"} name="answer" defaultValue={answer} rows={3} required maxLength={2000} />
      <CheckboxField name="isPublic" defaultChecked={isPublic || !answer} label="Show this question and answer publicly on the event page" hint="Only the asker's first name is shown." />
      <SubmitButton size="sm" pendingText="Sending…">
        {answer ? "Update answer" : "Send answer"}
      </SubmitButton>
    </ActionForm>
  );
}

export function QuestionToggles({ id, isPublic, archived, answered }: { id: string; isPublic: boolean; archived: boolean; answered: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {answered && !archived && (
        <ActionForm action={questionVisibilityAction} showMessage={false}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="public" value={isPublic ? "0" : "1"} />
          <SubmitButton variant="ghost" size="sm">
            {isPublic ? "Hide from event page" : "Show on event page"}
          </SubmitButton>
        </ActionForm>
      )}
      <ActionForm action={archiveQuestionAction} showMessage={false}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="archive" value={archived ? "0" : "1"} />
        <SubmitButton variant="ghost" size="sm">
          {archived ? "Restore" : "Archive"}
        </SubmitButton>
      </ActionForm>
    </div>
  );
}

export function InquiryStatusForm({ id, status }: { id: string; status: InquiryStatus }) {
  const { t } = useT();
  return (
    <ActionForm action={inquiryStatusAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`status-${id}`}>
        {t("Status")}
      </label>
      <select id={`status-${id}`} name="status" defaultValue={status} className={cn(controlClass, "w-auto border-line py-1.5")}>
        {INQUIRY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(INQUIRY_STATUS_LABELS[s])}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1.5 text-xs text-slate-600">
        <input type="checkbox" name="notify" defaultChecked className="size-3.5 accent-brand-700" /> {t("Email the sponsor")}
      </label>
      <SubmitButton size="sm" variant="outline">
        Update
      </SubmitButton>
    </ActionForm>
  );
}
