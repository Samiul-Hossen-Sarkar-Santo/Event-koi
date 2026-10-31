import "server-only";
import type { Types } from "mongoose";
import type { IEvent } from "../models/event";
import type { IUser } from "../models/user";
import type { ICategory, INotification } from "../models/misc";
import type { CategoryDTO, EventCardDTO, EventDetailDTO, NotificationDTO, OrganizerSummary, ProfileDTO } from "@/lib/types";

type OrganizerDoc = Pick<IUser, "_id" | "name" | "username" | "organization" | "avatar">;
export type EventWithOrganizer = Omit<IEvent, "organizer"> & { organizer: OrganizerDoc | Types.ObjectId | null };

export const ORGANIZER_FIELDS = "name username organization avatar";

export function toOrganizerSummary(o: OrganizerDoc | Types.ObjectId | null | undefined): OrganizerSummary {
  if (!o || !("username" in o)) {
    return { id: o ? String(o) : "", name: "Deleted organizer", username: "", organization: null, avatarUrl: null };
  }
  return {
    id: String(o._id),
    name: o.name,
    username: o.username,
    organization: o.organization || null,
    avatarUrl: o.avatar?.url ?? null,
  };
}

export function toEventCard(e: EventWithOrganizer): EventCardDTO {
  return {
    id: String(e._id),
    slug: e.slug,
    title: e.title,
    summary: e.summary,
    category: e.category,
    startAt: e.startAt,
    endAt: e.endAt ?? null,
    registrationDeadline: e.registrationDeadline ?? null,
    mode: e.mode,
    venue: e.venue ?? "",
    city: e.city ?? "",
    fee: e.fee ?? "",
    coverUrl: e.coverImage?.url ?? null,
    status: e.status,
    organizer: toOrganizerSummary(e.organizer),
    stats: {
      views: e.stats?.views ?? 0,
      registrationClicks: e.stats?.registrationClicks ?? 0,
      favorites: e.stats?.favorites ?? 0,
    },
    removalRequest: e.removalRequest?.at ? { kind: e.removalRequest.kind ?? "delete", reason: e.removalRequest.reason ?? "", at: e.removalRequest.at } : null,
    publishedAt: e.publishedAt ?? null,
    createdAt: e.createdAt,
  };
}

export function toEventDetail(e: EventWithOrganizer): EventDetailDTO {
  return {
    ...toEventCard(e),
    description: e.description,
    eligibility: e.eligibility ?? "",
    teamSize: e.teamSize ?? "",
    prizes: e.prizes ?? "",
    rules: e.rules ?? "",
    schedule: e.schedule ?? "",
    registrationUrl: e.registrationUrl ?? "",
    contact: {
      email: e.contact?.email ?? "",
      phone: e.contact?.phone ?? "",
      website: e.contact?.website ?? "",
      facebook: e.contact?.facebook ?? "",
    },
    speakers: (e.speakers ?? []).map((s) => ({ name: s.name, title: s.title ?? "" })),
    sponsors: (e.sponsors ?? []).map((s) => ({ name: s.name, website: s.website ?? "", tier: s.tier })),
    faqs: (e.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
    moderationReason: e.status === "suspended" ? (e.moderation?.reason ?? "") : null,
    updatedAt: e.updatedAt,
  };
}

export function toCategory(c: ICategory, eventCount?: number): CategoryDTO {
  return {
    id: String(c._id),
    slug: c.slug,
    name: c.name,
    description: c.description ?? "",
    icon: c.icon,
    color: c.color,
    sortOrder: c.sortOrder,
    status: c.status,
    isActive: c.isActive,
    eventCount,
  };
}

export function toNotification(n: INotification): NotificationDTO {
  return {
    id: String(n._id),
    kind: n.kind,
    title: n.title,
    body: n.body,
    link: n.link || null,
    readAt: n.readAt ?? null,
    createdAt: n.createdAt,
  };
}

export function toProfile(u: IUser): ProfileDTO {
  return {
    id: String(u._id),
    name: u.name,
    username: u.username,
    email: u.email,
    role: u.role,
    emailVerified: Boolean(u.emailVerifiedAt),
    avatarUrl: u.avatar?.url ?? null,
    bio: u.bio ?? "",
    university: u.university ?? "",
    organization: u.organization ?? "",
    phone: u.phone ?? "",
    website: u.website ?? "",
    skills: u.skills ?? [],
    interests: u.interests ?? [],
    emailPrefs: { activity: u.emailPrefs?.activity ?? true, digest: u.emailPrefs?.digest ?? false },
    deletionRequestedAt: u.deletionRequest?.at ?? null,
    createdAt: u.createdAt,
  };
}

export function paginate<T>(items: T[], total: number, page: number, pageSize: number) {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}
