import "server-only";
import { randomBytes } from "node:crypto";
import { Types, type QueryFilter, type SortOrder } from "mongoose";
import { connectDB } from "../db";
import { Event, type IEvent } from "../models/event";
import { EventDailyStat, EventRevision, EventVisit, Favorite, Notification, Question, SponsorInquiry } from "../models/misc";
import { User } from "../models/user";
import { AppError } from "../errors";
import { deleteImage, uploadImage } from "../storage";
import { isSelectableCategory } from "./categories";
import { ORGANIZER_FIELDS, paginate, toEventCard, toEventDetail, type EventWithOrganizer } from "./mappers";
import { EVENT_FIELD_LABELS, LIMITS, TRAFFIC_SOURCES, TREND_EPOCH_MS, TREND_TAU_MS, type RemovalKind, type TrafficSource } from "@/lib/constants";
import { dhakaDay } from "@/lib/datetime";
import { canUnpublishFreely } from "@/lib/event-rules";
import { slugify } from "@/lib/utils";
import type { EventCardDTO, EventDetailDTO, OrganizerEventDTO, Paginated, SessionUser } from "@/lib/types";
import type { BrowseInput, EventInput } from "../validation";
import { accessFilter, roleOf } from "./event-team";
import { hitRateLimit, RATE_LIMITS } from "../security/rate-limit";
import { can, type EventRole } from "@/lib/event-team";

const DAY = 86400_000;

/** Published events that have not finished yet (ongoing multi-day events count as upcoming). */
function notFinished(now: Date): QueryFilter<IEvent> {
  return { $or: [{ endAt: { $gte: now } }, { endAt: null, startAt: { $gte: new Date(now.getTime() - 6 * 3600_000) } }] };
}

export async function browseEvents(input: BrowseInput): Promise<Paginated<EventCardDTO>> {
  await connectDB();
  const now = new Date();
  const page = input.page ?? 1;
  const pageSize = LIMITS.eventsPerPage;
  const when = input.when ?? "upcoming";
  const and: QueryFilter<IEvent>[] = [{ status: "published" }];

  if (when === "past") {
    and.push({ $or: [{ endAt: { $lt: now } }, { endAt: null, startAt: { $lt: now } }] });
  } else {
    and.push(notFinished(now));
    if (when === "this_week") and.push({ startAt: { $lte: new Date(now.getTime() + 7 * DAY) } });
    if (when === "this_month") and.push({ startAt: { $lte: new Date(now.getTime() + 30 * DAY) } });
  }
  if (input.category) and.push({ category: input.category });
  if (input.mode) and.push({ mode: input.mode });
  if (input.open) and.push({ $or: [{ registrationDeadline: null }, { registrationDeadline: { $gte: now } }] });
  if (input.q) and.push({ $text: { $search: input.q } });

  const sortKey = input.sort ?? (input.q ? "relevance" : when === "past" ? "recent_past" : "soonest");
  let sort: Record<string, SortOrder | { $meta: "textScore" }>;
  switch (sortKey) {
    case "newest":
      sort = { createdAt: -1 };
      break;
    case "deadline":
      and.push({ registrationDeadline: { $gte: now } });
      sort = { registrationDeadline: 1, startAt: 1 };
      break;
    case "popular":
      sort = { "stats.favorites": -1, "stats.views": -1, startAt: 1 };
      break;
    case "most_viewed":
      sort = { "stats.views": -1, startAt: 1 };
      break;
    case "trending":
      sort = { "stats.trend": -1, "stats.views": -1, startAt: 1 };
      break;
    case "relevance":
      sort = { score: { $meta: "textScore" }, startAt: 1 };
      break;
    case "recent_past":
      sort = { startAt: -1 };
      break;
    default:
      sort = when === "past" ? { startAt: -1 } : { startAt: 1 };
  }

  const filter: QueryFilter<IEvent> = { $and: and };
  const projection = input.q ? { score: { $meta: "textScore" } } : {};
  const [docs, total] = await Promise.all([
    Event.find(filter, projection)
      .sort(sort)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .select("-description -rules -prizes -schedule -faqs -sponsors -speakers")
      .populate("organizer", ORGANIZER_FIELDS)
      .lean<EventWithOrganizer[]>(),
    Event.countDocuments(filter),
  ]);
  return paginate(docs.map(toEventCard), total, page, pageSize);
}

export async function listUpcoming(opts: { limit: number; sort?: "soonest" | "deadline" | "popular" | "trending"; excludeId?: string; category?: string }) {
  await connectDB();
  const now = new Date();
  const and: QueryFilter<IEvent>[] = [{ status: "published" }, notFinished(now)];
  if (opts.excludeId) and.push({ _id: { $ne: new Types.ObjectId(opts.excludeId) } });
  if (opts.category) and.push({ category: opts.category });
  let sort: Record<string, SortOrder> = { startAt: 1 };
  if (opts.sort === "deadline") {
    and.push({ registrationDeadline: { $gte: now } });
    sort = { registrationDeadline: 1 };
  } else if (opts.sort === "popular") {
    sort = { "stats.favorites": -1, "stats.views": -1, startAt: 1 };
  } else if (opts.sort === "trending") {
    and.push({ "stats.trend": { $gt: 0 } });
    sort = { "stats.trend": -1, startAt: 1 };
  }
  const docs = await Event.find({ $and: and })
    .sort(sort)
    .limit(opts.limit)
    .select("-description -rules -prizes -schedule -faqs -sponsors -speakers")
    .populate("organizer", ORGANIZER_FIELDS)
    .lean<EventWithOrganizer[]>();
  return docs.map(toEventCard);
}

export async function platformCounts() {
  await connectDB();
  const now = new Date();
  const [upcoming, organizers] = await Promise.all([
    Event.countDocuments({ status: "published", ...notFinished(now) }),
    User.countDocuments({ role: "organizer", status: "active" }),
  ]);
  return { upcoming, organizers };
}

/** Only the organizer who owns an event may edit it or ask for it to be deleted. Admins moderate instead. */
function isOwner(viewer: SessionUser | null, organizerId: string) {
  return Boolean(viewer && viewer.id === organizerId);
}

/**
 * Public event page data. Non-published events are visible only to their organizer
 * and to admins (who need to see them to moderate).
 */
export async function getEventBySlug(
  slug: string,
  viewer: SessionUser | null,
): Promise<{ event: EventDetailDTO; isOwner: boolean; role: EventRole | null; isAdmin: boolean } | null> {
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) return null;
  await connectDB();
  const doc = await Event.findOne({ slug }).populate("organizer", ORGANIZER_FIELDS).lean<EventWithOrganizer>();
  if (!doc) return null;
  const event = toEventDetail(doc);
  // isOwner means "on this event's team" (owner, event admin or moderator); `role` says which.
  const role = roleOf({ organizer: doc.organizer as never, team: doc.team }, viewer?.id);
  const admin = viewer?.role === "admin";
  if (event.status !== "published" && !role && !admin) return null;
  return { event, isOwner: Boolean(role), role, isAdmin: admin };
}

/** Lightweight lookup for metadata (no auth: only published events). */
export async function getPublishedEventMeta(slug: string) {
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) return null;
  await connectDB();
  return Event.findOne({ slug, status: "published" })
    .select("title summary coverImage startAt endAt mode venue city category slug updatedAt registrationUrl organizer")
    .populate("organizer", ORGANIZER_FIELDS)
    .lean<EventWithOrganizer>();
}

export async function getEventForEdit(id: string, user: SessionUser): Promise<EventDetailDTO> {
  if (!Types.ObjectId.isValid(id)) throw new AppError("Event not found.", "NOT_FOUND");
  await connectDB();
  const doc = await Event.findById(id).populate("organizer", ORGANIZER_FIELDS).lean<EventWithOrganizer>();
  if (!doc) throw new AppError("Event not found.", "NOT_FOUND");
  const event = toEventDetail(doc);
  const role = roleOf({ organizer: doc.organizer as never, team: doc.team }, user.id);
  if (!can(role, "edit")) throw new AppError("You can only edit your own events.", "FORBIDDEN");
  return Object.assign(event, { myRole: role! });
}

function newSlug(title: string) {
  return `${slugify(title, 70)}-${randomBytes(3).toString("hex")}`;
}

function toDoc(input: EventInput) {
  return {
    title: input.title,
    summary: input.summary,
    description: input.description,
    category: input.category,
    startAt: input.startAt!,
    endAt: input.endAt,
    registrationDeadline: input.registrationDeadline,
    mode: input.mode,
    venue: input.venue,
    city: input.city,
    eligibility: input.eligibility,
    teamSize: input.teamSize,
    fee: input.fee,
    prizes: input.prizes,
    rules: input.rules,
    schedule: input.schedule,
    registrationUrl: input.registrationUrl,
    contact: { email: input.contactEmail, phone: input.contactPhone, website: input.contactWebsite, facebook: input.contactFacebook },
    speakers: input.speakers,
    sponsors: input.sponsors,
    faqs: input.faqs,
  };
}

function assertCanPost(user: SessionUser) {
  if (user.role !== "organizer" && user.role !== "admin") throw new AppError("Only organizer accounts can post events.", "FORBIDDEN");
  if (!user.emailVerified) throw new AppError("Please confirm your email address before posting events.", "FORBIDDEN");
  if (!user.restrictions.canPost) throw new AppError("Your account is currently restricted from posting events.", "FORBIDDEN");
}

export async function createEvent(user: SessionUser, input: EventInput, cover: File | null): Promise<{ id: string; slug: string; status: string }> {
  assertCanPost(user);
  if (!input.confirmRights) throw new AppError("Please confirm you are authorised to publish this event.", "BAD_REQUEST", { confirmRights: "Required" });
  if (!(await isSelectableCategory(input.category))) throw new AppError("Choose a category from the list.", "BAD_REQUEST", { category: "Invalid category" });
  if (input.publish === "publish" && input.startAt! < new Date(Date.now() - DAY)) {
    throw new AppError("The start date is in the past.", "BAD_REQUEST", { startAt: "Choose a future date" });
  }
  await connectDB();
  const coverImage = cover ? await uploadImage(cover, "events", LIMITS.coverMaxBytes) : null;
  try {
    const status = input.publish === "publish" ? "published" : "draft";
    const doc = await Event.create({
      ...toDoc(input),
      slug: newSlug(input.title),
      organizer: new Types.ObjectId(user.id),
      coverImage,
      status,
      publishedAt: status === "published" ? new Date() : null,
    });
    return { id: String(doc._id), slug: doc.slug, status: doc.status };
  } catch (err) {
    if (coverImage) await deleteImage(coverImage.publicId);
    throw err;
  }
}

export async function updateEvent(user: SessionUser, id: string, input: EventInput, cover: File | null) {
  if (!Types.ObjectId.isValid(id)) throw new AppError("Event not found.", "NOT_FOUND");
  await connectDB();
  const event = await Event.findById(id);
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  if (!can(roleOf(event, user.id), "edit")) throw new AppError("You can only edit your own events.", "FORBIDDEN");
  assertCanPost(user);
  // Taking a live event down after the first 24 hours needs an admin (see requestEventRemoval).
  if (event.status === "published" && input.publish !== "publish" && !canUnpublishFreely(event.publishedAt)) {
    throw new AppError("This event has been live for more than 24 hours, so it can only be unpublished by an admin. Use “Unpublish or delete this event” at the bottom of this page.", "FORBIDDEN");
  }

  const previousCover = event.coverImage?.url ?? null;
  const previousStatus = event.status;
  if (event.category !== input.category && !(await isSelectableCategory(input.category))) {
    throw new AppError("Choose a category from the list.", "BAD_REQUEST", { category: "Invalid category" });
  }

  const next = toDoc(input);
  const changes: { field: string; before: string; after: string }[] = [];
  for (const [field, value] of Object.entries(next)) {
    const before = historyValue((event as unknown as Record<string, unknown>)[field]);
    const after = historyValue(value);
    if (before !== after) changes.push({ field, before, after });
  }
  Object.assign(event, next);

  if (cover) {
    const uploaded = await uploadImage(cover, "events", LIMITS.coverMaxBytes);
    const old = event.coverImage?.publicId;
    event.coverImage = uploaded;
    if (old) await deleteImage(old);
  } else if (input.removeCover && event.coverImage) {
    await deleteImage(event.coverImage.publicId);
    event.coverImage = null;
  }

  // Suspended events stay suspended; organizers can switch between draft and published.
  if (event.status !== "suspended") {
    event.status = input.publish === "publish" ? "published" : "draft";
    if (event.status === "published" && !event.publishedAt) event.publishedAt = new Date();
  }
  if (cover) changes.push({ field: "coverImage", before: previousCover ?? "", after: event.coverImage?.url ?? "" });
  else if (input.removeCover && previousCover) changes.push({ field: "coverImage", before: previousCover, after: "" });
  if (previousStatus !== event.status) changes.push({ field: "status", before: previousStatus, after: event.status });
  await event.save();
  if (changes.length) {
    await EventRevision.create({ event: event._id, organizer: event.organizer, editor: new Types.ObjectId(user.id), eventTitle: event.title, changes });
    await notifyAdminsOfEdit(String(event._id), event.title, user, changes.map((c) => c.field));
  }
  return { id: String(event._id), slug: event.slug, status: event.status };
}

const EDIT_PREFIX = "Changed: ";

/**
 * Tell every admin (except the editor) that an event was edited, with a link to its full
 * history. Repeated edits within two hours update the same unread notification instead of
 * piling up new ones.
 */
async function notifyAdminsOfEdit(eventId: string, title: string, editor: SessionUser, fields: string[]) {
  const admins = await User.find({ role: "admin", status: "active", _id: { $ne: new Types.ObjectId(editor.id) } }).select("_id").lean();
  if (!admins.length) return;
  const link = `/admin/events/${eventId}/history`;
  const label = (f: string) => EVENT_FIELD_LABELS[f] ?? f;
  const shortTitle = title.length > 90 ? `${title.slice(0, 89)}…` : title;
  const since = new Date(Date.now() - 2 * 3600_000);
  await Promise.all(
    admins.map(async (a) => {
      const open = await Notification.findOne({ user: a._id, link, readAt: null, createdAt: { $gte: since } }).select("body").lean();
      const previous = open?.body.startsWith(EDIT_PREFIX) ? open.body.slice(EDIT_PREFIX.length).split(", ") : [];
      const body = `${EDIT_PREFIX}${[...new Set([...previous, ...fields.map(label)])].join(", ")}`.slice(0, 2000);
      if (open) await Notification.updateOne({ _id: open._id }, { $set: { body } });
      else await Notification.create({ user: a._id, kind: "moderation", title: `"${shortTitle}" was edited by @${editor.username}`, body, link });
    }),
  );
}

/** Plain-text form of a field value for the edit history. */
function historyValue(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    const plain = JSON.parse(JSON.stringify(v), (_k, val) => (_k === "_id" ? undefined : val));
    if (Array.isArray(plain) && plain.length === 0) return "";
    if (!Array.isArray(plain) && Object.values(plain as Record<string, unknown>).every((x) => !x)) return "";
    return JSON.stringify(plain);
  }
  return String(v);
}

/**
 * Organizers cannot delete events, or unpublish them after the first 24 hours, on their
 * own: people may already have registered or paid. They ask, and an admin decides.
 */
export async function requestEventRemoval(user: SessionUser, id: string, kind: RemovalKind, reason: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError("Event not found.", "NOT_FOUND");
  await connectDB();
  const event = await Event.findById(id).select("title organizer status removalRequest");
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  if (!isOwner(user, String(event.organizer))) throw new AppError("You can only request changes to your own events.", "FORBIDDEN");
  if (event.removalRequest?.at) throw new AppError("You already have a pending request for this event. An admin will review it soon.");
  if (kind === "unpublish" && event.status !== "published") throw new AppError("Only published events can be unpublished.");
  event.removalRequest = { kind, reason, at: new Date() };
  await event.save();
  return { title: event.title };
}

export async function cancelEventRemovalRequest(user: SessionUser, id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError("Event not found.", "NOT_FOUND");
  await connectDB();
  const event = await Event.findById(id).select("title organizer removalRequest");
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  if (!isOwner(user, String(event.organizer))) throw new AppError("You can only manage your own events.", "FORBIDDEN");
  event.removalRequest = null;
  await event.save();
  return { title: event.title };
}

/** Remove an event and everything that hangs off it. */
export async function purgeEvent(eventId: Types.ObjectId, coverPublicId?: string | null) {
  await Promise.all([
    Question.deleteMany({ event: eventId }),
    SponsorInquiry.deleteMany({ event: eventId }),
    Favorite.deleteMany({ event: eventId }),
    EventVisit.deleteMany({ event: eventId }),
    EventDailyStat.deleteMany({ event: eventId }),
    Event.deleteOne({ _id: eventId }),
  ]);
  if (coverPublicId) await deleteImage(coverPublicId);
}

/** Events the user owns or helps run (any team role), with their role on each. */
export async function listOrganizerEvents(organizerId: string): Promise<OrganizerEventDTO[]> {
  await connectDB();
  const docs = await Event.find(accessFilter(organizerId, "stats"))
    .sort({ startAt: -1 })
    .select("-description -rules -prizes -schedule -faqs -sponsors -speakers")
    .populate("organizer", ORGANIZER_FIELDS)
    .lean<EventWithOrganizer[]>();
  return docs.map((d) => ({
    ...toEventCard(d),
    registrationClicks: d.stats?.registrationClicks ?? 0,
    myRole: roleOf({ organizer: d.organizer as never, team: d.team }, organizerId) ?? "moderator",
  }));
}

/** Private counters for the organizer's own event page. */
export async function getOwnerStats(eventId: string, ownerId: string) {
  if (!Types.ObjectId.isValid(eventId)) return null;
  await connectDB();
  const e = await Event.findOne({ _id: eventId, ...accessFilter(ownerId, "stats") }).select("stats").lean();
  return e ? { views: e.stats?.views ?? 0, registrationClicks: e.stats?.registrationClicks ?? 0, favorites: e.stats?.favorites ?? 0 } : null;
}

export async function listPublicEventsByOrganizer(organizerId: string) {
  await connectDB();
  const docs = await Event.find({ organizer: new Types.ObjectId(organizerId), status: "published" })
    .sort({ startAt: -1 })
    .limit(60)
    .select("-description -rules -prizes -schedule -faqs -sponsors -speakers")
    .populate("organizer", ORGANIZER_FIELDS)
    .lean<EventWithOrganizer[]>();
  return docs.map(toEventCard);
}

/**
 * Count a person once per event: opening the page ("view") or pressing Register ("register").
 * Returns true if this was a new person. Duplicate visits are ignored by a unique index.
 * New views also feed the trending score, the traffic-source totals and the daily chart.
 */
export async function recordVisit(
  eventId: string,
  kind: "view" | "register",
  visitor: string | null,
  source: TrafficSource = "direct",
  now: Date = new Date(),
  ip?: string,
): Promise<boolean> {
  if (!visitor || !Types.ObjectId.isValid(eventId)) return false;
  await connectDB();
  // Anonymous visitors are told apart by address and browser, and the browser part is easy to
  // fake. Capping new anonymous visitors per address stops one person inflating the numbers.
  if (ip && visitor.startsWith("a:")) {
    const [limit, windowSeconds] = kind === "view" ? RATE_LIMITS.anonViewsPerIpEvent : RATE_LIMITS.anonClicksPerIpEvent;
    if (!(await hitRateLimit(`visit:${kind}:${eventId}:${ip}`, limit, windowSeconds)).ok) return false;
  }
  const event = new Types.ObjectId(eventId);
  try {
    await EventVisit.create({ event, kind, visitor });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return false;
    throw err;
  }
  const inc: Record<string, number> =
    kind === "view"
      ? { "stats.views": 1, "stats.trend": Math.exp((now.getTime() - TREND_EPOCH_MS) / TREND_TAU_MS), [`stats.sources.${source}`]: 1 }
      : { "stats.registrationClicks": 1 };
  const res = await Event.updateOne({ _id: event, status: "published" }, { $inc: inc });
  if (res.modifiedCount) {
    const day = dhakaDay(now);
    await EventDailyStat.updateOne(
      { event, day },
      { $inc: kind === "view" ? { views: 1 } : { registerClicks: 1 }, $setOnInsert: { date: new Date(`${day}T00:00:00+06:00`) } },
      { upsert: true },
    );
  }
  return true;
}

/** Organizer-only analytics for one event: daily views and clicks for the last `days` days, and traffic sources. */
export async function getEventAnalytics(eventId: string, ownerId: string, days = 30, now: Date = new Date()) {
  if (!Types.ObjectId.isValid(eventId)) return null;
  await connectDB();
  const e = await Event.findOne({ _id: eventId, ...accessFilter(ownerId, "stats") }).select("title slug stats status publishedAt").lean();
  if (!e) return null;
  const keys = Array.from({ length: days }, (_, i) => dhakaDay(new Date(now.getTime() - (days - 1 - i) * 86400_000)));
  const rows = await EventDailyStat.find({ event: e._id, day: { $gte: keys[0] } }).lean();
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return {
    id: String(e._id),
    title: e.title,
    slug: e.slug,
    status: e.status,
    totals: { views: e.stats?.views ?? 0, registrationClicks: e.stats?.registrationClicks ?? 0, favorites: e.stats?.favorites ?? 0 },
    daily: keys.map((day) => ({ day, views: byDay.get(day)?.views ?? 0, registerClicks: byDay.get(day)?.registerClicks ?? 0 })),
    sources: TRAFFIC_SOURCES.map((s) => ({ source: s, views: e.stats?.sources?.[s] ?? 0 })).sort((a, b) => b.views - a.views),
  };
}

export async function registrationTarget(eventId: string): Promise<{ url: string; organizerId: string } | null> {
  if (!Types.ObjectId.isValid(eventId)) return null;
  await connectDB();
  const event = await Event.findOne({ _id: eventId, status: "published" }).select("registrationUrl organizer").lean();
  if (!event?.registrationUrl) return null;
  return { url: event.registrationUrl, organizerId: String(event.organizer) };
}

export async function organizerStats(organizerId: string) {
  await connectDB();
  const oid = new Types.ObjectId(organizerId);
  const now = new Date();
  // Chart window: four months back to one month ahead, grouped by when events take place.
  const windowStart = new Date(now.getFullYear(), now.getMonth() - 4, 1);
  const windowEnd = new Date(now.getFullYear(), now.getMonth() + 2, 1);
  const [totals, upcoming, pendingQuestions, newInquiries, monthly, byCategory, top] = await Promise.all([
    Event.aggregate<{ events: number; views: number; clicks: number; favorites: number }>([
      { $match: { organizer: oid } },
      {
        $group: {
          _id: null,
          events: { $sum: 1 },
          views: { $sum: "$stats.views" },
          clicks: { $sum: "$stats.registrationClicks" },
          favorites: { $sum: "$stats.favorites" },
        },
      },
    ]),
    Event.countDocuments({ organizer: oid, status: "published", ...notFinished(now) }),
    Event.find(accessFilter(organizerId, "questions")).select("_id").lean().then((ev) => Question.countDocuments({ event: { $in: ev.map((x) => x._id) }, status: "pending" })),
    Event.find(accessFilter(organizerId, "inquiries")).select("_id").lean().then((ev) => SponsorInquiry.countDocuments({ event: { $in: ev.map((x) => x._id) }, status: "new" })),
    Event.aggregate<{ _id: { y: number; m: number }; events: number; views: number; clicks: number }>([
      { $match: { organizer: oid, startAt: { $gte: windowStart, $lt: windowEnd } } },
      {
        $group: {
          _id: { y: { $year: { date: "$startAt", timezone: "Asia/Dhaka" } }, m: { $month: { date: "$startAt", timezone: "Asia/Dhaka" } } },
          events: { $sum: 1 },
          views: { $sum: "$stats.views" },
          clicks: { $sum: "$stats.registrationClicks" },
        },
      },
    ]),
    Event.aggregate<{ _id: string; n: number }>([{ $match: { organizer: oid } }, { $group: { _id: "$category", n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
    Event.find({ organizer: oid })
      .sort({ "stats.views": -1 })
      .limit(5)
      .select("title slug stats status startAt")
      .lean(),
  ]);

  const months: { label: string; date: Date; events: number; views: number; clicks: number }[] = [];
  for (let i = -4; i <= 1; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const hit = monthly.find((x) => x._id.y === d.getFullYear() && x._id.m === d.getMonth() + 1);
    months.push({
      label: d.toLocaleString("en-US", { month: "short" }),
      date: d,
      events: hit?.events ?? 0,
      views: hit?.views ?? 0,
      clicks: hit?.clicks ?? 0,
    });
  }
  const t = totals[0] ?? { events: 0, views: 0, clicks: 0, favorites: 0 };
  return {
    totals: { events: t.events, views: t.views, clicks: t.clicks, favorites: t.favorites, upcoming, pendingQuestions, newInquiries },
    months,
    byCategory: byCategory.map((c) => ({ category: c._id, count: c.n })),
    top: top.map((e) => ({
      id: String(e._id),
      title: e.title,
      slug: e.slug,
      status: e.status,
      startAt: e.startAt,
      views: e.stats?.views ?? 0,
      clicks: e.stats?.registrationClicks ?? 0,
      favorites: e.stats?.favorites ?? 0,
    })),
  };
}

export async function sitemapEvents() {
  await connectDB();
  return Event.find({ status: "published" }).sort({ updatedAt: -1 }).limit(5000).select("slug updatedAt").lean();
}

export async function getOrganizerPublicProfile(username: string) {
  if (!/^[a-z0-9_]{3,30}$/.test(username)) return null;
  await connectDB();
  const user = await User.findOne({ username, role: { $in: ["organizer", "admin"] }, status: "active" })
    .select("name username organization avatar bio website createdAt")
    .lean();
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.name,
    username: user.username,
    organization: user.organization ?? "",
    avatarUrl: user.avatar?.url ?? null,
    bio: user.bio ?? "",
    website: user.website ?? "",
    createdAt: user.createdAt,
  };
}
