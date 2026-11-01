"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { addTeamMember, changeTeamRole, removeTeamMember, transferOwnership } from "@/server/services/event-team";
import { audit } from "@/server/services/audit";
import { getClientIp } from "@/server/security/request";
import { teamAddSchema, teamRoleSchema, teamTransferSchema } from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { isObjectId, parseForm } from "./helpers";

async function organizer() {
  const user = await getCurrentUser();
  if (!user) throw new AppError("Your session has expired. Please sign in again.", "UNAUTHORIZED");
  if (user.role !== "organizer" && user.role !== "admin") throw new AppError("Organizer access required.", "FORBIDDEN");
  return user;
}

function ids(formData: FormData, withUser = true) {
  const eventId = formData.get("eventId");
  const userId = formData.get("userId");
  if (!isObjectId(eventId) || (withUser && !isObjectId(userId))) throw new AppError("Item not found.", "NOT_FOUND");
  return { eventId, userId: String(userId ?? "") };
}

export async function addTeamMemberAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const { eventId } = ids(formData, false);
    const { member, role } = parseForm(teamAddSchema, formData);
    const r = await addTeamMember(user, eventId, member, role);
    await audit({ actorId: user.id, action: "event.team_added", summary: `Added @${r.username} as ${role} on "${r.title}"`, targetType: "Event", targetId: eventId, ip: await getClientIp() });
    refresh();
    return { ok: true, message: "Added to the team. They will get a notification." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function changeTeamRoleAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const { eventId, userId } = ids(formData);
    const { role } = parseForm(teamRoleSchema, formData);
    const r = await changeTeamRole(user, eventId, userId, role);
    await audit({ actorId: user.id, action: "event.team_role", summary: `Changed a team role to ${role} on "${r.title}"`, targetType: "Event", targetId: eventId, ip: await getClientIp() });
    refresh();
    return { ok: true, message: "Role updated." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function removeTeamMemberAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  let leftTeam = false;
  try {
    const user = await organizer();
    const { eventId, userId } = ids(formData);
    const r = await removeTeamMember(user, eventId, userId);
    await audit({ actorId: user.id, action: r.leaving ? "event.team_left" : "event.team_removed", summary: `${r.leaving ? "Left" : "Removed someone from"} the team of "${r.title}"`, targetType: "Event", targetId: eventId, ip: await getClientIp() });
    leftTeam = r.leaving;
    if (!leftTeam) {
      refresh();
      return { ok: true, message: "Removed from the team." };
    }
  } catch (err) {
    return toActionError(err);
  }
  redirect("/organizer/events");
}

export async function transferOwnershipAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const { eventId, userId } = ids(formData);
    parseForm(teamTransferSchema, formData);
    const r = await transferOwnership(user, eventId, userId);
    await audit({ actorId: user.id, action: "event.transferred", summary: `Handed "${r.title}" over to @${r.newOwner}`, targetType: "Event", targetId: eventId, ip: await getClientIp() });
    refresh();
    return { ok: true, message: "Done! They own the event now, and you stay on as an event admin." };
  } catch (err) {
    return toActionError(err);
  }
}
