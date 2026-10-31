"use client";

import {
  adminDeleteEventAction,
  appealDecisionAction,
  removalDecisionAction,
  accountDeletionDecisionAction,
  broadcastAction,
  deleteQuestionAction,
  moderateCategoryAction,
  resolveReportAction,
  saveCategoryAction,
  suspendEventAction,
  userRestrictionsAction,
  userRoleAction,
  userStatusAction,
  warnUserAction,
} from "@/actions/admin";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { CATEGORY_ICONS, type AccountStatus, type Role } from "@/lib/constants";
import type { CategoryDTO } from "@/lib/types";
import { useT } from "@/i18n/client";

export function EventModerationForms({ id, status }: { id: string; status: string }) {
  const { t } = useT();
  return (
    <div className="flex flex-wrap items-start gap-2">
      {status === "suspended" ? (
        <ActionForm action={suspendEventAction} className="flex items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="suspend" value="0" />
          <SubmitButton variant="outline" size="sm">
            Restore
          </SubmitButton>
        </ActionForm>
      ) : (
        <details>
          <summary className="inline-flex h-8 cursor-pointer list-none items-center rounded-lg border border-line bg-surface px-3 text-sm font-semibold hover:bg-slate-50 [&::-webkit-details-marker]:hidden">{t("Suspend…")}</summary>
          <ActionForm action={suspendEventAction} className="mt-2 w-72 space-y-2 rounded-lg border border-line bg-surface p-3 shadow-lg">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="suspend" value="1" />
            <TextAreaField label="Reason (sent to the organizer)" name="reason" rows={2} required maxLength={1000} />
            <SubmitButton variant="danger" size="sm">
              Suspend event
            </SubmitButton>
          </ActionForm>
        </details>
      )}
      <details>
        <summary className="inline-flex h-8 cursor-pointer list-none items-center rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50 [&::-webkit-details-marker]:hidden">{t("Delete…")}</summary>
        <ActionForm action={adminDeleteEventAction} className="mt-2 w-72 space-y-2 rounded-lg border border-red-200 bg-surface p-3 shadow-lg">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="confirm" value="yes" />
          <TextAreaField label="Reason (sent to the organizer)" name="reason" rows={2} maxLength={1000} />
          <SubmitButton variant="danger" size="sm">
            Delete permanently
          </SubmitButton>
        </ActionForm>
      </details>
    </div>
  );
}

export function UserStatusForm({ id, status }: { id: string; status: AccountStatus }) {
  return (
    <ActionForm action={userStatusAction} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <SelectField
        label="Account status"
        name="status"
        defaultValue={status}
        options={[
          { value: "active", label: "Active" },
          { value: "suspended", label: "Suspended" },
          { value: "banned", label: "Banned" },
        ]}
      />
      <TextField label="Suspension length in days" name="days" type="number" min={0} max={365} defaultValue={7} hint="Only for suspensions. 0 means until an admin lifts it." />
      <TextAreaField label="Reason (emailed to the user)" name="reason" rows={2} maxLength={1000} />
      <SubmitButton size="sm">Update status</SubmitButton>
    </ActionForm>
  );
}

export function UserRoleForm({ id, role }: { id: string; role: Role }) {
  return (
    <ActionForm action={userRoleAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <SelectField
        label="Role"
        name="role"
        defaultValue={role}
        options={[
          { value: "user", label: "User" },
          { value: "organizer", label: "Organizer" },
          { value: "admin", label: "Admin" },
        ]}
      />
      <SubmitButton size="md" variant="outline">
        Change role
      </SubmitButton>
    </ActionForm>
  );
}

export function UserRestrictionsForm({ id, r }: { id: string; r: { canPost: boolean; canAsk: boolean; canReport: boolean } }) {
  return (
    <ActionForm action={userRestrictionsAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <CheckboxField name="canPost" defaultChecked={r.canPost} label="Can post events" />
      <CheckboxField name="canAsk" defaultChecked={r.canAsk} label="Can ask questions" />
      <CheckboxField name="canReport" defaultChecked={r.canReport} label="Can report content" />
      <SubmitButton size="sm" variant="outline">
        Save restrictions
      </SubmitButton>
    </ActionForm>
  );
}

export function WarnUserForm({ id }: { id: string }) {
  return (
    <ActionForm action={warnUserAction} className="space-y-2" resetOnSuccess>
      <input type="hidden" name="id" value={id} />
      <TextAreaField label="Warning message" name="reason" rows={2} required maxLength={1000} hint="Sent by email and as a notification." />
      <SubmitButton size="sm" variant="outline">
        Send warning
      </SubmitButton>
    </ActionForm>
  );
}

export function ResolveReportForm({ id }: { id: string }) {
  return (
    <ActionForm action={resolveReportAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <TextField className="min-w-56 flex-1" label="Note" name="note" optional maxLength={1000} placeholder="What did you do?" />
      <SubmitButton size="md" name="status" value="resolved">
        Resolve
      </SubmitButton>
      <SubmitButton size="md" variant="outline" name="status" value="dismissed">
        Dismiss
      </SubmitButton>
    </ActionForm>
  );
}

export function DeleteQuestionForm({ id }: { id: string }) {
  return (
    <ActionForm action={deleteQuestionAction}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton size="sm" variant="danger">
        Delete question
      </SubmitButton>
    </ActionForm>
  );
}

export function AppealDecisionForm({ id }: { id: string }) {
  return (
    <ActionForm action={appealDecisionAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <TextAreaField label="Response to the user" name="response" rows={2} optional maxLength={2000} />
      <div className="flex gap-2">
        <SubmitButton size="sm" name="decision" value="approved">
          Approve and restore
        </SubmitButton>
        <SubmitButton size="sm" variant="outline" name="decision" value="rejected">
          Reject
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function RemovalDecisionForm({ id, kind }: { id: string; kind: "unpublish" | "delete" }) {
  return (
    <ActionForm action={removalDecisionAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <TextAreaField label="Message to the organizer" name="response" rows={2} optional maxLength={1000} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton size="sm" variant="danger" name="decision" value="approved" pendingText="Saving…">
          {kind === "delete" ? "Approve and delete" : "Approve and unpublish"}
        </SubmitButton>
        <SubmitButton size="sm" variant="outline" name="decision" value="rejected" pendingText="Saving…">
          Keep the event
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function AccountDeletionDecisionForm({ id }: { id: string }) {
  return (
    <ActionForm action={accountDeletionDecisionAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <TextAreaField label="Message to the person (only sent if you decline)" name="response" rows={2} optional maxLength={1000} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton size="sm" variant="danger" name="decision" value="approved" pendingText="Saving…">
          Approve and delete account
        </SubmitButton>
        <SubmitButton size="sm" variant="outline" name="decision" value="rejected" pendingText="Saving…">
          Decline
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function CategoryForm({ category }: { category?: CategoryDTO }) {
  return (
    <ActionForm action={saveCategoryAction} className="grid gap-3 sm:grid-cols-6 sm:items-end" resetOnSuccess={!category}>
      {category && <input type="hidden" name="id" value={category.id} />}
      <TextField className="sm:col-span-2" label="Name" name="name" defaultValue={category?.name} required maxLength={60} />
      <TextField className="sm:col-span-2" label="Slug" name="slug" defaultValue={category?.slug} required maxLength={60} hint="Used in links. Changing it updates its events." />
      <SelectField label="Icon" name="icon" defaultValue={category?.icon ?? "calendar"} options={CATEGORY_ICONS.map((i) => ({ value: i, label: i }))} />
      <TextField label="Colour" name="color" type="color" defaultValue={category?.color ?? "#f97316"} className="[&_input]:h-10 [&_input]:p-1" />
      <TextField className="sm:col-span-3" label="Description" name="description" defaultValue={category?.description} optional maxLength={200} />
      <TextField label="Order" name="sortOrder" type="number" min={0} max={1000} defaultValue={category?.sortOrder ?? 100} />
      <CheckboxField className="pb-2" name="isActive" defaultChecked={category ? category.isActive : true} label="Active" />
      <SubmitButton size="md" variant={category ? "outline" : "primary"}>
        {category ? "Save" : "Add category"}
      </SubmitButton>
    </ActionForm>
  );
}

export function ModerateCategoryForm({ id }: { id: string }) {
  return (
    <ActionForm action={moderateCategoryAction} className="flex gap-2">
      <input type="hidden" name="id" value={id} />
      <SubmitButton size="sm" name="approve" value="1">
        Approve
      </SubmitButton>
      <SubmitButton size="sm" variant="outline" name="approve" value="0">
        Reject
      </SubmitButton>
    </ActionForm>
  );
}

export function BroadcastForm() {
  return (
    <ActionForm action={broadcastAction} className="space-y-4" resetOnSuccess>
      <SelectField
        label="Send to"
        name="audience"
        options={[
          { value: "all", label: "Everyone (active accounts)" },
          { value: "users", label: "Participants only" },
          { value: "organizers", label: "Organizers only" },
        ]}
      />
      <TextField label="Title" name="title" required maxLength={140} />
      <TextAreaField label="Message" name="body" rows={5} required maxLength={2000} />
      <TextField label="Link" name="link" optional placeholder="/events?category=hackathon" hint="A page on this site, starting with /." />
      <CheckboxField name="sendEmail" label="Also email people who opted in to updates" hint="Capped at 250 emails per announcement to stay within free email plan limits." />
      <SubmitButton pendingText="Sending…">Send announcement</SubmitButton>
    </ActionForm>
  );
}
