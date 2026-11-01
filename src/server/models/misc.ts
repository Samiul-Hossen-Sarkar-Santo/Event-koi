/**
 * Smaller collections. Each model lives in this file to keep imports simple.
 */
import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  APPEAL_STATUSES,
  CATEGORY_ICONS,
  INQUIRY_STATUSES,
  QUESTION_STATUSES,
  REPORT_REASONS,
  REPORT_STATUSES,
  type AppealStatus,
  type InquiryStatus,
  type QuestionStatus,
  type ReportReason,
  type ReportStatus,
} from "@/lib/constants";

const DAY = 24 * 60 * 60;

function getModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (models[name] as Model<T>) || model<T>(name, schema);
}

/* ------------------------------ Category ------------------------------ */
export interface ICategory {
  _id: Types.ObjectId;
  slug: string;
  name: string;
  description?: string;
  icon: string;
  color: string;
  sortOrder: number;
  status: "approved" | "pending" | "rejected";
  isActive: boolean;
  suggestedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}
const categorySchema = new Schema<ICategory>(
  {
    slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 60 },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 200 },
    icon: { type: String, enum: CATEGORY_ICONS, default: "calendar" },
    color: { type: String, default: "#f97316", match: /^#[0-9a-fA-F]{6}$/ },
    sortOrder: { type: Number, default: 100 },
    status: { type: String, enum: ["approved", "pending", "rejected"], default: "approved" },
    isActive: { type: Boolean, default: true },
    suggestedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ status: 1, isActive: 1, sortOrder: 1 });
export const Category = getModel<ICategory>("Category", categorySchema);

/* ------------------------------ Favorite ------------------------------ */
export interface IFavorite {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  event: Types.ObjectId;
  createdAt: Date;
}
const favoriteSchema = new Schema<IFavorite>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
favoriteSchema.index({ user: 1, event: 1 }, { unique: true });
favoriteSchema.index({ user: 1, createdAt: -1 });
favoriteSchema.index({ event: 1 });
export const Favorite = getModel<IFavorite>("Favorite", favoriteSchema);

/* ------------------------------ Question ------------------------------ */
export interface IQuestion {
  _id: Types.ObjectId;
  event: Types.ObjectId;
  organizer: Types.ObjectId;
  asker: Types.ObjectId | null;
  askerName: string;
  question: string;
  answer?: string;
  answeredAt?: Date | null;
  isPublic: boolean;
  status: QuestionStatus;
  createdAt: Date;
  updatedAt: Date;
}
const questionSchema = new Schema<IQuestion>(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    organizer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    asker: { type: Schema.Types.ObjectId, ref: "User", default: null },
    askerName: { type: String, required: true, maxlength: 80 },
    question: { type: String, required: true, maxlength: 1000 },
    answer: { type: String, maxlength: 2000 },
    answeredAt: { type: Date, default: null },
    isPublic: { type: Boolean, default: false },
    status: { type: String, enum: QUESTION_STATUSES, default: "pending" },
  },
  { timestamps: true },
);
questionSchema.index({ event: 1, isPublic: 1, answeredAt: -1 });
questionSchema.index({ organizer: 1, status: 1, createdAt: -1 });
questionSchema.index({ asker: 1, createdAt: -1 });
export const Question = getModel<IQuestion>("Question", questionSchema);

/* --------------------------- Sponsor inquiry --------------------------- */
export interface ISponsorInquiry {
  _id: Types.ObjectId;
  event: Types.ObjectId;
  organizer: Types.ObjectId;
  company: string;
  contactName: string;
  email: string;
  phone?: string;
  message: string;
  locale?: "en" | "bn";
  status: InquiryStatus;
  createdAt: Date;
  updatedAt: Date;
}
const inquirySchema = new Schema<ISponsorInquiry>(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    organizer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    company: { type: String, required: true, maxlength: 120 },
    contactName: { type: String, required: true, maxlength: 80 },
    email: { type: String, required: true, maxlength: 254 },
    phone: { type: String, maxlength: 30 },
    message: { type: String, required: true, maxlength: 2000 },
    locale: { type: String, enum: ["en", "bn"], default: "en" },
    status: { type: String, enum: INQUIRY_STATUSES, default: "new" },
  },
  { timestamps: true },
);
inquirySchema.index({ organizer: 1, status: 1, createdAt: -1 });
inquirySchema.index({ event: 1 });
export const SponsorInquiry = getModel<ISponsorInquiry>("SponsorInquiry", inquirySchema);

/* ------------------------------- Report ------------------------------- */
export interface IReport {
  _id: Types.ObjectId;
  targetType: "event" | "user" | "question";
  targetId: Types.ObjectId;
  targetLabel: string;
  reporter: Types.ObjectId | null;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  resolutionNote?: string;
  handledBy?: Types.ObjectId | null;
  handledAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
const reportSchema = new Schema<IReport>(
  {
    targetType: { type: String, enum: ["event", "user", "question"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    targetLabel: { type: String, required: true, maxlength: 200 },
    reporter: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, maxlength: 1000 },
    status: { type: String, enum: REPORT_STATUSES, default: "open" },
    resolutionNote: { type: String, maxlength: 1000 },
    handledBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    handledAt: { type: Date, default: null },
  },
  { timestamps: true },
);
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetType: 1, targetId: 1 });
reportSchema.index({ reporter: 1, targetId: 1 });
export const Report = getModel<IReport>("Report", reportSchema);

/* ------------------------------- Appeal ------------------------------- */
export interface IAppeal {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  email: string;
  message: string;
  status: AppealStatus;
  response?: string;
  handledBy?: Types.ObjectId | null;
  handledAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
const appealSchema = new Schema<IAppeal>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    email: { type: String, required: true },
    message: { type: String, required: true, maxlength: 2000 },
    status: { type: String, enum: APPEAL_STATUSES, default: "pending" },
    response: { type: String, maxlength: 2000 },
    handledBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    handledAt: { type: Date, default: null },
  },
  { timestamps: true },
);
appealSchema.index({ status: 1, createdAt: -1 });
appealSchema.index({ user: 1, createdAt: -1 });
export const Appeal = getModel<IAppeal>("Appeal", appealSchema);

/* ------------------------------- Warning ------------------------------- */
export interface IWarning {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  issuedBy: Types.ObjectId;
  reason: string;
  createdAt: Date;
}
const warningSchema = new Schema<IWarning>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    issuedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
warningSchema.index({ user: 1, createdAt: -1 });
export const Warning = getModel<IWarning>("Warning", warningSchema);

/* ---------------------------- Notification ---------------------------- */
export interface INotification {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  kind: "announcement" | "question" | "answer" | "inquiry" | "moderation" | "account";
  title: string;
  body: string;
  link?: string;
  readAt: Date | null;
  createdAt: Date;
}
const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: {
      type: String,
      enum: ["announcement", "question", "answer", "inquiry", "moderation", "account"],
      default: "announcement",
    },
    title: { type: String, required: true, maxlength: 140 },
    body: { type: String, required: true, maxlength: 2000 },
    link: { type: String, maxlength: 300 },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * DAY });
export const Notification = getModel<INotification>("Notification", notificationSchema);

/* ------------------------------ Audit log ------------------------------ */
export interface IAuditLog {
  _id: Types.ObjectId;
  actor: Types.ObjectId | null;
  action: string;
  targetType?: string;
  targetId?: Types.ObjectId | null;
  summary: string;
  ip?: string;
  createdAt: Date;
}
const auditSchema = new Schema<IAuditLog>(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true },
    targetType: { type: String },
    targetId: { type: Schema.Types.ObjectId, default: null },
    summary: { type: String, required: true, maxlength: 500 },
    ip: { type: String, maxlength: 64 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.index({ createdAt: -1 });
auditSchema.index({ actor: 1, createdAt: -1 });
auditSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * DAY, name: "audit_ttl" });
export const AuditLog = getModel<IAuditLog>("AuditLog", auditSchema);

/* ------------------------------- Session ------------------------------- */
export interface ISession {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  userAgent?: string;
  ip?: string;
  createdAt: Date;
}
const sessionSchema = new Schema<ISession>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    userAgent: { type: String, maxlength: 300 },
    ip: { type: String, maxlength: 64 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
sessionSchema.index({ tokenHash: 1 }, { unique: true });
sessionSchema.index({ user: 1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Session = getModel<ISession>("Session", sessionSchema);

/* -------------------------------- Token -------------------------------- */
export interface IToken {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: "verify_email" | "reset_password";
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}
const tokenSchema = new Schema<IToken>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["verify_email", "reset_password"], required: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
tokenSchema.index({ tokenHash: 1 }, { unique: true });
tokenSchema.index({ user: 1, type: 1 });
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Token = getModel<IToken>("Token", tokenSchema);

/* ------------------------------ Rate limit ------------------------------ */
export interface IRateLimit {
  _id: string;
  count: number;
  expiresAt: Date;
}
const rateLimitSchema = new Schema<IRateLimit>({
  _id: { type: String },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RateLimit = getModel<IRateLimit>("RateLimit", rateLimitSchema);

/* ------------------------------ Event history ------------------------------ */

/**
 * One saved edit of an event: which fields changed, from what, to what.
 * Kept for 12 months, even after the event is deleted, so moderators can see what a
 * listing said before it was changed (for example a swapped payment number).
 */
export interface IEventRevision {
  _id: Types.ObjectId;
  event: Types.ObjectId;
  organizer: Types.ObjectId;
  editor: Types.ObjectId | null;
  eventTitle: string;
  changes: { field: string; before: string; after: string }[];
  createdAt: Date;
}

const revisionSchema = new Schema<IEventRevision>(
  {
    event: { type: Schema.Types.ObjectId, required: true },
    organizer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    editor: { type: Schema.Types.ObjectId, ref: "User", default: null },
    eventTitle: { type: String, required: true },
    changes: { type: [{ field: String, before: String, after: String, _id: false }], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
revisionSchema.index({ event: 1, createdAt: -1 });
revisionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * DAY, name: "revision_ttl" });
export const EventRevision = getModel<IEventRevision>("EventRevision", revisionSchema);

/* ------------------------------ Event counters ------------------------------ */

/**
 * Remembers that one person (an account, or an anonymous hash of IP + browser) opened
 * an event or clicked its register button, so each person is counted once.
 * Entries expire after 90 days; a person who comes back later counts again.
 */
export interface IEventVisit {
  event: Types.ObjectId;
  kind: "view" | "register";
  visitor: string;
  createdAt: Date;
}

const visitSchema = new Schema<IEventVisit>(
  {
    event: { type: Schema.Types.ObjectId, required: true },
    kind: { type: String, enum: ["view", "register"], required: true },
    visitor: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
visitSchema.index({ event: 1, kind: 1, visitor: 1 }, { unique: true });
visitSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * DAY, name: "visit_ttl" });
export const EventVisit = getModel<IEventVisit>("EventVisit", visitSchema);

/**
 * Per-day totals for an event (Bangladesh calendar days), for the organizer's chart.
 * Only counts, no personal data. Kept for 13 months.
 */
export interface IEventDailyStat {
  event: Types.ObjectId;
  day: string; // YYYY-MM-DD in Asia/Dhaka
  date: Date; // midnight of that day, used for expiry
  views: number;
  registerClicks: number;
}

const dailySchema = new Schema<IEventDailyStat>({
  event: { type: Schema.Types.ObjectId, required: true },
  day: { type: String, required: true },
  date: { type: Date, required: true },
  views: { type: Number, default: 0 },
  registerClicks: { type: Number, default: 0 },
});
dailySchema.index({ event: 1, day: 1 }, { unique: true });
dailySchema.index({ date: 1 }, { expireAfterSeconds: 400 * DAY, name: "daily_ttl" });
export const EventDailyStat = getModel<IEventDailyStat>("EventDailyStat", dailySchema);

/**
 * Site-wide traffic, one row per Bangladesh calendar day: every visit (a browser session that
 * opened the site) and unique visitors. Only counts, no personal data. Kept forever so the
 * all-time total stays right.
 */
export interface ISiteDailyStat {
  day: string; // YYYY-MM-DD in Asia/Dhaka
  visits: number;
  visitors: number;
}

const siteDailySchema = new Schema<ISiteDailyStat>({
  day: { type: String, required: true },
  visits: { type: Number, default: 0 },
  visitors: { type: Number, default: 0 },
});
siteDailySchema.index({ day: 1 }, { unique: true });
export const SiteDailyStat = getModel<ISiteDailyStat>("SiteDailyStat", siteDailySchema);

/** Who has been counted today (hashed visitor key), so each person counts once per day. Expires after 2 days. */
export interface ISiteVisitor {
  day: string;
  visitor: string;
  createdAt: Date;
}

const siteVisitorSchema = new Schema<ISiteVisitor>(
  {
    day: { type: String, required: true },
    visitor: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
siteVisitorSchema.index({ day: 1, visitor: 1 }, { unique: true });
siteVisitorSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2 * DAY, name: "site_visitor_ttl" });
export const SiteVisitor = getModel<ISiteVisitor>("SiteVisitor", siteVisitorSchema);
