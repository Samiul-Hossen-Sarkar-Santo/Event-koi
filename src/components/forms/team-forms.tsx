"use client";

import { useState } from "react";
import { addTeamMemberAction, changeTeamRoleAction, removeTeamMemberAction, transferOwnershipAction } from "@/actions/team";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { SelectField, TextField } from "@/components/ui/field";
import { Avatar } from "@/components/ui/avatar";
import { controlClass } from "@/components/ui/styles";
import { EVENT_TEAM_ROLES, type EventTeamRole } from "@/lib/constants";
import { canManageMember, EVENT_ROLE_HINTS, EVENT_ROLE_LABELS, type EventRole } from "@/lib/event-team";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

export type TeamMember = { id: string; name: string; username: string; avatarUrl: string | null; role: EventRole; canPost: boolean };

/** The people who run one event, with the actions the viewer's role allows. */
export function TeamList({ eventId, members, myRole, myId }: { eventId: string; members: TeamMember[]; myRole: EventRole; myId: string }) {
  const { t } = useT();
  return (
    <ul className="divide-y divide-line">
      {members.map((m) => {
        const isMe = m.id === myId;
        const manageable = m.role !== "owner" && canManageMember(myRole, m.role);
        return (
          <li key={m.id} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
            <Avatar name={m.name} url={m.avatarUrl} size={44} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">
                {m.name} {isMe && <span className="font-normal text-muted">({t("you")})</span>}
              </p>
              <p className="text-sm text-muted">
                @{m.username} · {t(EVENT_ROLE_LABELS[m.role])}
              </p>
            </div>
            {manageable && myRole === "owner" && (
              <ActionForm action={changeTeamRoleAction} className="flex items-center gap-2" showMessage={false}>
                <input type="hidden" name="eventId" value={eventId} />
                <input type="hidden" name="userId" value={m.id} />
                <label className="sr-only" htmlFor={`role-${m.id}`}>
                  {t("Role")}
                </label>
                <select id={`role-${m.id}`} name="role" defaultValue={m.role} className={cn(controlClass, "w-auto border-line py-1.5 text-sm")}>
                  {EVENT_TEAM_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {t(EVENT_ROLE_LABELS[r])}
                    </option>
                  ))}
                </select>
                <SubmitButton variant="outline" size="sm" pendingText="Saving…">
                  Save
                </SubmitButton>
              </ActionForm>
            )}
            {(manageable || (isMe && m.role !== "owner")) && (
              <ActionForm action={removeTeamMemberAction} showMessage={false}>
                <input type="hidden" name="eventId" value={eventId} />
                <input type="hidden" name="userId" value={m.id} />
                <SubmitButton variant="ghost" size="sm" className="text-red-700" pendingText="Removing…">
                  {isMe ? "Leave team" : "Remove"}
                </SubmitButton>
              </ActionForm>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function AddTeamMemberForm({ eventId, myRole }: { eventId: string; myRole: EventRole }) {
  const { t } = useT();
  const roles = EVENT_TEAM_ROLES.filter((r) => canManageMember(myRole, r));
  const [role, setRole] = useState<EventTeamRole>(roles[roles.length - 1] ?? "moderator");
  return (
    <ActionForm action={addTeamMemberAction} className="grid gap-4 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end" resetOnSuccess>
      <input type="hidden" name="eventId" value={eventId} />
      <TextField label="Username or email" name="member" required maxLength={254} placeholder="e.g. @bup_ict_club" autoComplete="off" />
      <SelectField
        label="Role"
        name="role"
        value={role}
        onChange={(e) => setRole(e.target.value as EventTeamRole)}
        options={roles.map((r) => ({ value: r, label: EVENT_ROLE_LABELS[r] }))}
      />
      <SubmitButton pendingText="Adding…">Add to team</SubmitButton>
      <p className="text-sm text-muted sm:col-span-3">{t(EVENT_ROLE_HINTS[role])}</p>
    </ActionForm>
  );
}

/** Owner only: hand the event over to someone already on the team. */
export function TransferOwnershipForm({ eventId, candidates }: { eventId: string; candidates: TeamMember[] }) {
  const { t } = useT();
  return (
    <ActionForm action={transferOwnershipAction} className="grid gap-4 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end" resetOnSuccess keepInline>
      <input type="hidden" name="eventId" value={eventId} />
      <SelectField
        label="New owner"
        name="userId"
        required
        placeholder="Choose someone on the team"
        options={candidates.map((c) => ({ value: c.id, label: `${c.name} (@${c.username})` }))}
      />
      <TextField label="Type HAND OVER to confirm" name="confirm" required autoComplete="off" />
      <SubmitButton variant="danger" pendingText="Handing over…">
        Hand over
      </SubmitButton>
      <p className="text-sm text-muted sm:col-span-3">{t("They become the owner shown on the event page. You stay on the team as an event admin.")}</p>
    </ActionForm>
  );
}
