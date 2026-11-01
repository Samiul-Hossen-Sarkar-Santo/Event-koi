/**
 * Who can do what on one event. Safe for client and server.
 *
 * - owner: posted the event (or received it by handover). Everything below, plus asking an
 *   admin to unpublish or delete it, handing it over, and managing the whole team.
 * - admin (event admin): edits the event, answers questions, handles sponsor inquiries,
 *   sees stats, and can add or remove moderators.
 * - moderator: answers questions and sees stats. Cannot edit the event.
 */
import { msg } from "@/i18n/translate";
import type { EventTeamRole } from "./constants";

export type EventRole = "owner" | EventTeamRole;

export const EVENT_ROLE_LABELS: Record<EventRole, string> = {
  owner: msg("Owner"),
  admin: msg("Event admin"),
  moderator: msg("Event moderator"),
};

export const EVENT_ROLE_HINTS: Record<EventTeamRole, string> = {
  admin: msg("Can edit the event, answer questions, handle sponsor inquiries, see stats and add moderators."),
  moderator: msg("Can answer questions and see stats."),
};

export type EventPermission = "edit" | "questions" | "inquiries" | "stats" | "removal" | "transfer" | "team";

const PERMISSIONS: Record<EventPermission, EventRole[]> = {
  edit: ["owner", "admin"],
  questions: ["owner", "admin", "moderator"],
  inquiries: ["owner", "admin"],
  stats: ["owner", "admin", "moderator"],
  removal: ["owner"],
  transfer: ["owner"],
  team: ["owner", "admin"],
};

export function can(role: EventRole | null | undefined, permission: EventPermission): boolean {
  return Boolean(role && PERMISSIONS[permission].includes(role));
}

/** Team roles that have a permission (the owner always has every permission). */
export function teamRolesWith(permission: EventPermission): EventTeamRole[] {
  return PERMISSIONS[permission].filter((r): r is EventTeamRole => r !== "owner");
}

/** Whether `actor` may add, change or remove a team member who has (or will have) `targetRole`. */
export function canManageMember(actor: EventRole | null, targetRole: EventTeamRole): boolean {
  if (actor === "owner") return true;
  if (actor === "admin") return targetRole === "moderator";
  return false;
}
