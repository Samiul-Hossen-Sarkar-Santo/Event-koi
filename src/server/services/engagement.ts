import "server-only";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { Event } from "../models/event";
import { User } from "../models/user";
import { Favorite, Question, Report, SponsorInquiry } from "../models/misc";
import { AppError } from "../errors";
import { sendMail } from "../email/mailer";
import { emails } from "../email/templates";
import { notify } from "./audit";
import { eventIdsFor, recipientsFor, roleOf } from "./event-team";
import { can } from "@/lib/event-team";
import { ORGANIZER_FIELDS, toEventCard, type EventWithOrganizer } from "./mappers";
import { INQUIRY_STATUS_LABELS, type InquiryStatus, type ReportReason } from "@/lib/constants";
import type { EventCardDTO, InquiryDTO, OrganizerQuestionDTO, PublicQuestionDTO, SessionUser } from "@/lib/types";

const oid = (id: string) => new Types.ObjectId(id);
function assertId(id: string, what = "Item") {
  if (!Types.ObjectId.isValid(id)) throw new AppError(`${what} not found.`, "NOT_FOUND");
}

/* ------------------------------- Favorites ------------------------------- */

export async function toggleFavorite(userId: string, eventId: string): Promise<boolean> {
  assertId(eventId, "Event");
  await connectDB();
  const existing = await Favorite.findOneAndDelete({ user: oid(userId), event: oid(eventId) }).lean();
  if (existing) {
    await Event.updateOne({ _id: eventId, "stats.favorites": { $gt: 0 } }, { $inc: { "stats.favorites": -1 } });
    return false;
  }
  const event = await Event.exists({ _id: eventId, status: "published" });
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  try {
    await Favorite.create({ user: oid(userId), event: oid(eventId) });
    await Event.updateOne({ _id: eventId }, { $inc: { "stats.favorites": 1 } });
  } catch (err: unknown) {
    if (!(err && typeof err === "object" && "code" in err && (err as { code: number }).code === 11000)) throw err;
  }
  return true;
}

export async function isFavorite(userId: string, eventId: string): Promise<boolean> {
  await connectDB();
  return Boolean(await Favorite.exists({ user: oid(userId), event: oid(eventId) }));
}

export async function listFavorites(userId: string): Promise<EventCardDTO[]> {
  await connectDB();
  const favs = await Favorite.find({ user: oid(userId) }).sort({ createdAt: -1 }).limit(200).lean();
  if (!favs.length) return [];
  const events = await Event.find({ _id: { $in: favs.map((f) => f.event) }, status: "published" })
    .select("-description -rules -prizes -schedule -faqs -sponsors -speakers")
    .populate("organizer", ORGANIZER_FIELDS)
    .lean<EventWithOrganizer[]>();
  const byId = new Map(events.map((e) => [String(e._id), e]));
  return favs.map((f) => byId.get(String(f.event))).filter((e): e is EventWithOrganizer => Boolean(e)).map(toEventCard);
}

/* ------------------------------- Questions ------------------------------- */

export async function askQuestion(user: SessionUser, eventId: string, question: string) {
  assertId(eventId, "Event");
  if (!user.emailVerified) throw new AppError("Please confirm your email address before asking questions.", "FORBIDDEN");
  if (!user.restrictions.canAsk) throw new AppError("Your account is currently restricted from asking questions.", "FORBIDDEN");
  await connectDB();
  const event = await Event.findOne({ _id: eventId, status: "published" }).select("organizer team title").lean();
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  if (roleOf(event, user.id)) throw new AppError("You cannot ask questions on your own event.");
  await Question.create({ event: event._id, organizer: event.organizer, asker: oid(user.id), askerName: user.name, question });
  // The owner and everyone on the team who answers questions hears about it.
  const people = await User.find({ _id: { $in: await recipientsFor(event, "questions") } }).select("email emailPrefs locale").lean();
  for (const person of people) {
    await notify(person._id, { kind: "question", title: `New question on ${event.title}`, body: question.slice(0, 300), link: "/organizer/questions" });
    if (person.emailPrefs?.activity !== false) await sendMail(emails.newQuestion(person.email, event.title, question, person.locale));
  }
}

export async function listPublicQuestions(eventId: string): Promise<PublicQuestionDTO[]> {
  await connectDB();
  const qs = await Question.find({ event: oid(eventId), isPublic: true, status: "answered" }).sort({ answeredAt: -1 }).limit(50).lean();
  return qs.map((q) => ({ id: String(q._id), question: q.question, answer: q.answer ?? "", askerName: firstName(q.askerName), answeredAt: q.answeredAt ?? null }));
}

/** Show only a first name publicly. */
function firstName(name: string) {
  const first = name.trim().split(/\s+/)[0] || "Someone";
  return first.length > 20 ? first.slice(0, 20) : first;
}

export async function listMyQuestions(userId: string) {
  await connectDB();
  const qs = await Question.find({ asker: oid(userId) }).sort({ createdAt: -1 }).limit(100).populate("event", "title slug").lean();
  return qs.map((q) => {
    const ev = q.event as unknown as { _id: Types.ObjectId; title: string; slug: string } | null;
    return {
      id: String(q._id),
      question: q.question,
      answer: q.answer ?? "",
      status: q.status,
      createdAt: q.createdAt,
      answeredAt: q.answeredAt ?? null,
      event: ev ? { title: ev.title, slug: ev.slug } : null,
    };
  });
}

export async function listOrganizerQuestions(user: SessionUser, status: "pending" | "answered" | "archived"): Promise<OrganizerQuestionDTO[]> {
  await connectDB();
  const events = await eventIdsFor(user.id, "questions");
  const qs = await Question.find({ event: { $in: events }, status }).sort({ createdAt: -1 }).limit(200).populate("event", "title slug").lean();
  return qs.map((q) => {
    const ev = q.event as unknown as { _id: Types.ObjectId; title: string; slug: string } | null;
    return {
      id: String(q._id),
      question: q.question,
      answer: q.answer ?? "",
      askerName: q.askerName,
      answeredAt: q.answeredAt ?? null,
      status: q.status,
      isPublic: q.isPublic,
      createdAt: q.createdAt,
      event: ev ? { id: String(ev._id), title: ev.title, slug: ev.slug } : { id: "", title: "Deleted event", slug: "" },
    };
  });
}

async function ownQuestion(user: SessionUser, questionId: string) {
  assertId(questionId, "Question");
  await connectDB();
  const q = await Question.findById(questionId);
  if (!q) throw new AppError("Question not found.", "NOT_FOUND");
  if (user.role !== "admin") {
    const event = await Event.findById(q.event).select("organizer team").lean();
    if (!event || !can(roleOf(event, user.id), "questions")) throw new AppError("Question not found.", "NOT_FOUND");
  }
  return q;
}

export async function answerQuestion(user: SessionUser, questionId: string, answer: string, isPublic: boolean) {
  const q = await ownQuestion(user, questionId);
  const firstAnswer = !q.answer;
  q.answer = answer;
  q.isPublic = isPublic;
  q.status = "answered";
  q.answeredAt = new Date();
  await q.save();
  if (q.asker) {
    const [asker, event] = await Promise.all([
      User.findById(q.asker).select("email emailPrefs locale").lean(),
      Event.findById(q.event).select("title slug").lean(),
    ]);
    if (event) {
      await notify(q.asker, {
        kind: "answer",
        title: `Your question about ${event.title} was answered`,
        body: answer.slice(0, 300),
        link: `/events/${event.slug}`,
      });
      if (firstAnswer && asker && asker.emailPrefs?.activity !== false) {
        await sendMail(emails.questionAnswered(asker.email, event.title, event.slug, q.question, answer, asker.locale));
      }
    }
  }
}

export async function setQuestionVisibility(user: SessionUser, questionId: string, isPublic: boolean) {
  const q = await ownQuestion(user, questionId);
  if (isPublic && !q.answer) throw new AppError("Answer the question before making it public.");
  q.isPublic = isPublic;
  await q.save();
}

export async function setQuestionArchived(user: SessionUser, questionId: string, archived: boolean) {
  const q = await ownQuestion(user, questionId);
  q.status = archived ? "archived" : q.answer ? "answered" : "pending";
  if (archived) q.isPublic = false;
  await q.save();
}

/* --------------------------- Sponsor inquiries --------------------------- */

export async function createInquiry(
  eventId: string,
  data: { company: string; contactName: string; email: string; phone: string; message: string; locale?: "en" | "bn" },
) {
  assertId(eventId, "Event");
  await connectDB();
  const event = await Event.findOne({ _id: eventId, status: "published" }).select("organizer team title").lean();
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  await SponsorInquiry.create({ event: event._id, organizer: event.organizer, ...data });
  const people = await User.find({ _id: { $in: await recipientsFor(event, "inquiries") } }).select("email emailPrefs locale").lean();
  for (const person of people) {
    await notify(person._id, { kind: "inquiry", title: `Sponsorship inquiry for ${event.title}`, body: `${data.company} wants to talk about sponsoring.`, link: "/organizer/inquiries" });
    if (person.emailPrefs?.activity !== false) await sendMail(emails.newInquiry(person.email, event.title, data.company, person.locale));
  }
}

export async function listOrganizerInquiries(user: SessionUser, archived: boolean): Promise<InquiryDTO[]> {
  await connectDB();
  const events = await eventIdsFor(user.id, "inquiries");
  const filter = archived ? { event: { $in: events }, status: "archived" as const } : { event: { $in: events }, status: { $ne: "archived" as const } };
  const docs = await SponsorInquiry.find(filter).sort({ createdAt: -1 }).limit(200).populate("event", "title slug").lean();
  return docs.map((d) => {
    const ev = d.event as unknown as { _id: Types.ObjectId; title: string; slug: string } | null;
    return {
      id: String(d._id),
      company: d.company,
      contactName: d.contactName,
      email: d.email,
      phone: d.phone ?? "",
      message: d.message,
      status: d.status,
      createdAt: d.createdAt,
      event: ev ? { id: String(ev._id), title: ev.title, slug: ev.slug } : { id: "", title: "Deleted event", slug: "" },
    };
  });
}

export async function updateInquiryStatus(user: SessionUser, inquiryId: string, status: InquiryStatus, notifySponsor: boolean) {
  assertId(inquiryId, "Inquiry");
  await connectDB();
  const inq = await SponsorInquiry.findById(inquiryId);
  if (!inq) throw new AppError("Inquiry not found.", "NOT_FOUND");
  if (user.role !== "admin") {
    const event = await Event.findById(inq.event).select("organizer team").lean();
    if (!event || !can(roleOf(event, user.id), "inquiries")) throw new AppError("Inquiry not found.", "NOT_FOUND");
  }
  const changed = inq.status !== status;
  inq.status = status;
  await inq.save();
  if (changed && notifySponsor && status !== "archived" && status !== "new") {
    const event = await Event.findById(inq.event).select("title contact").lean();
    if (event) {
      await sendMail(emails.inquiryStatus(inq.email, inq.contactName, event.title, INQUIRY_STATUS_LABELS[status], event.contact?.email || null, inq.locale ?? "en"));
    }
  }
}

/* -------------------------------- Reports -------------------------------- */

export async function createReport(
  user: SessionUser,
  target: { type: "event" | "user" | "question"; id: string },
  reason: ReportReason,
  details: string,
) {
  assertId(target.id, "Item");
  if (!user.restrictions.canReport) throw new AppError("Your account is currently restricted from reporting.", "FORBIDDEN");
  await connectDB();
  let label = "";
  if (target.type === "event") {
    const e = await Event.findById(target.id).select("title organizer").lean();
    if (!e) throw new AppError("Event not found.", "NOT_FOUND");
    if (String(e.organizer) === user.id) throw new AppError("You cannot report your own event.");
    label = e.title;
  } else if (target.type === "user") {
    const u = await User.findById(target.id).select("username").lean();
    if (!u) throw new AppError("User not found.", "NOT_FOUND");
    if (String(u._id) === user.id) throw new AppError("You cannot report yourself.");
    label = `@${u.username}`;
  } else {
    const q = await Question.findById(target.id).select("question").lean();
    if (!q) throw new AppError("Question not found.", "NOT_FOUND");
    label = q.question.slice(0, 120);
  }
  const duplicate = await Report.exists({ reporter: oid(user.id), targetId: oid(target.id), status: "open" });
  if (duplicate) return; // already reported and pending review
  await Report.create({ targetType: target.type, targetId: oid(target.id), targetLabel: label, reporter: oid(user.id), reason, details });
}
