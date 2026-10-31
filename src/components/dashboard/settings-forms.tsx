"use client";

import { useState } from "react";
import { useT } from "@/i18n/client";
import { formatDateTime } from "@/lib/datetime";
import {
  avatarAction,
  changePasswordAction,
  cancelAccountDeletionAction,
  deleteAccountAction,
  emailPrefsAction,
  removeAvatarAction,
  updateProfileAction,
  upgradeOrganizerAction,
} from "@/actions/account";
import { signOutEverywhereAction } from "@/actions/auth";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { CheckboxField, TextAreaField, PasswordField, TextField } from "@/components/ui/field";
import { Avatar } from "@/components/ui/avatar";
import type { ProfileDTO } from "@/lib/types";

export function ProfileForm({ profile }: { profile: ProfileDTO }) {
  return (
    <ActionForm action={updateProfileAction} className="grid gap-4 sm:grid-cols-2">
      <TextField label="Full name" name="name" defaultValue={profile.name} required maxLength={80} />
      <TextField label="University or school" name="university" defaultValue={profile.university} optional maxLength={120} />
      {profile.role !== "user" ? (
        <TextField label="Club or organization" name="organization" defaultValue={profile.organization} optional maxLength={120} hint="Shown on your events instead of your name." />
      ) : (
        <input type="hidden" name="organization" value={profile.organization} />
      )}
      <TextField label="Website" name="website" type="url" defaultValue={profile.website} optional placeholder="https://" />
      <TextField label="Phone" name="phone" type="tel" defaultValue={profile.phone} optional hint="Private. Never shown publicly." />
      <TextAreaField className="sm:col-span-2" label="Bio" name="bio" defaultValue={profile.bio} optional rows={3} maxLength={500} />
      <TextField label="Skills" name="skills" defaultValue={profile.skills.join(", ")} optional hint="Comma separated, e.g. Python, Design" />
      <TextField label="Interests" name="interests" defaultValue={profile.interests.join(", ")} optional hint="Comma separated, e.g. Hackathons, Debate" />
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function AvatarForm({ name, url }: { name: string; url: string | null }) {
  const [preview, setPreview] = useState<string | null>(null);
  const { t } = useT();
  return (
    <div className="flex flex-wrap items-center gap-5">
      <Avatar name={name} url={preview ?? url} size={72} />
      <div className="space-y-2">
        <ActionForm action={avatarAction} className="flex flex-wrap items-center gap-2">
          <input
            type="file"
            name="avatar"
            accept="image/jpeg,image/png,image/webp"
            className="block text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-slate-200"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
          />
          <SubmitButton size="sm" pendingText="Uploading…">
            Upload
          </SubmitButton>
        </ActionForm>
        <p className="text-xs text-slate-500">{t("JPG, PNG or WebP, up to 2 MB.")}</p>
        {url && (
          <ActionForm action={removeAvatarAction}>
            <SubmitButton variant="ghost" size="sm">
              Remove photo
            </SubmitButton>
          </ActionForm>
        )}
      </div>
    </div>
  );
}

export function EmailPrefsForm({ prefs }: { prefs: { activity: boolean; digest: boolean } }) {
  const { t } = useT();
  return (
    <ActionForm action={emailPrefsAction} className="space-y-3">
      <CheckboxField name="activity" defaultChecked={prefs.activity} label="Activity emails" hint="Replies to your questions, and new questions or sponsorship inquiries on your events." />
      <CheckboxField name="digest" defaultChecked={prefs.digest} label="Updates and announcements" hint="Occasional news about new events and features. Optional." />
      <p className="text-xs text-slate-500">{t("Security emails (password resets, account changes) are always sent.")}</p>
      <SubmitButton size="sm" pendingText="Saving…">
        Save preferences
      </SubmitButton>
    </ActionForm>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={changePasswordAction} className="grid gap-4 sm:max-w-md" resetOnSuccess>
      <PasswordField label="Current password" name="current" autoComplete="current-password" required />
      <PasswordField label="New password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters with a letter and a number." />
      <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" required />
      <div>
        <SubmitButton pendingText="Saving…">Change password</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function SignOutOthersForm() {
  return (
    <ActionForm action={signOutEverywhereAction}>
      <SubmitButton variant="outline" size="sm" pendingText="Signing out…">
        Sign out of all other devices
      </SubmitButton>
    </ActionForm>
  );
}

export function UpgradeForm({ verified }: { verified: boolean }) {
  const { t } = useT();
  if (!verified) return <p className="text-sm text-amber-800">{t("Confirm your email address first, then you can switch to an organizer account.")}</p>;
  return (
    <ActionForm action={upgradeOrganizerAction} className="flex flex-wrap items-end gap-3">
      <TextField className="min-w-64 flex-1" label="Club or organization name" name="organization" optional maxLength={120} />
      <SubmitButton pendingText="Switching…">Become an organizer</SubmitButton>
    </ActionForm>
  );
}

export function DeleteAccountForm({ isAdmin, hasEvents, requestedAt }: { isAdmin: boolean; hasEvents: boolean; requestedAt: string | null }) {
  const { t, lang } = useT();
  if (isAdmin) return <p className="text-sm text-slate-600">{t("Admin accounts cannot be deleted here. Ask another admin to change your role first.")}</p>;
  if (requestedAt) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">{t("Account deletion requested")}</p>
        <p className="mt-1">{t("You asked to delete your account on {date}. Because you have posted events, an admin reviews it first. Your account stays active until then.", { date: formatDateTime(requestedAt, lang) })}</p>
        <ActionForm action={cancelAccountDeletionAction} className="mt-3">
          <SubmitButton variant="outline" size="sm" pendingText="Cancelling…">
            Cancel request
          </SubmitButton>
        </ActionForm>
      </div>
    );
  }
  return (
    <details className="rounded-lg border border-red-200 bg-red-50/50 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-red-700">{t("Delete my account")}</summary>
      <div className="mt-3 space-y-3 text-sm text-slate-700">
        <p>
          {t("This permanently deletes your account, your saved events and notifications.")}{" "}
          <strong>{t("If you are an organizer, all your events are deleted too, along with their questions and sponsorship inquiries.")}</strong>{" "}
          {t("Questions you asked on other events stay with those organizers but are no longer linked to you. This cannot be undone.")}
        </p>
        {hasEvents && (
          <p className="rounded-md bg-amber-50 p-3 text-amber-900">
            {t("Because you have posted events, an admin reviews your request first (usually within a few days). This protects people who registered for or paid for your events. Your account stays active until then.")}
          </p>
        )}
        <ActionForm action={deleteAccountAction} className="grid gap-3 sm:max-w-md">
          <PasswordField label="Your password" name="password" autoComplete="current-password" required />
          <TextField label='Type "DELETE" to confirm' name="confirm" required autoComplete="off" />
          {hasEvents && <TextAreaField label="Why are you leaving?" name="reason" rows={2} optional maxLength={1000} />}
          <div>
            <SubmitButton variant="danger" pendingText={hasEvents ? "Sending…" : "Deleting…"}>
              {hasEvents ? "Request account deletion" : "Permanently delete account"}
            </SubmitButton>
          </div>
        </ActionForm>
      </div>
    </details>
  );
}
