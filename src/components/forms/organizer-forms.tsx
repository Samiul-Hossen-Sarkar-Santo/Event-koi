"use client";

import { deleteEventAction, suggestCategoryAction } from "@/actions/events";
import { answerQuestionAction, archiveQuestionAction, inquiryStatusAction, questionVisibilityAction } from "@/actions/organizer";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/field";
import { controlClass } from "@/components/ui/styles";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABELS, type InquiryStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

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

export function DeleteEventForm({ id, title }: { id: string; title: string }) {
  const { t } = useT();
  const [before, after] = t("This permanently removes {title}, its questions, sponsorship inquiries and saves. This cannot be undone. To hide it temporarily, unpublish it instead.").split("{title}");
  return (
    <details className="rounded-xl border border-red-200 bg-red-50/50 p-5">
      <summary className="cursor-pointer font-semibold text-red-700">{t("Delete this event")}</summary>
      <p className="mt-2 text-sm text-slate-700">
        {before}
        <strong>{title}</strong>
        {after}
      </p>
      <ActionForm action={deleteEventAction} className="mt-3">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="confirm" value="yes" />
        <SubmitButton variant="danger" pendingText="Deleting…">
          Delete permanently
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
