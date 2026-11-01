import { Schema, model, models, type Model, type Types } from "mongoose";
import { EVENT_MODES, EVENT_STATUSES, EVENT_TEAM_ROLES, REMOVAL_KINDS, SPONSOR_TIERS, type EventMode, type EventTeamRole, type EventStatus, type RemovalKind, type SponsorTier, type TrafficSource } from "@/lib/constants";

export interface IEvent {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string; // category slug
  /** The owner: the account that posted the event (or received it by handover). Shown publicly. */
  organizer: Types.ObjectId;
  /** Co-organizers with their own role on this event (see src/lib/event-team.ts for what each role can do). */
  team: { user: Types.ObjectId; role: EventTeamRole; addedBy?: Types.ObjectId | null; addedAt: Date }[];
  startAt: Date;
  endAt?: Date | null;
  registrationDeadline?: Date | null;
  mode: EventMode;
  venue?: string;
  city?: string;
  eligibility?: string;
  teamSize?: string;
  fee?: string;
  prizes?: string;
  rules?: string;
  schedule?: string;
  registrationUrl?: string;
  contact: { email?: string; phone?: string; website?: string; facebook?: string };
  speakers: { name: string; title?: string }[];
  sponsors: { name: string; website?: string; tier: SponsorTier }[];
  faqs: { question: string; answer: string }[];
  coverImage?: { url: string; publicId: string } | null;
  status: EventStatus;
  /** fromBan: suspended automatically because the organizer was banned (restored if the ban is lifted). */
  moderation?: { reason?: string; at?: Date; by?: Types.ObjectId; fromBan?: boolean } | null;
  /** Set when the organizer asks an admin to unpublish or delete the event. */
  removalRequest?: { kind: RemovalKind; reason: string; at: Date } | null;
  stats: { views: number; registrationClicks: number; favorites: number; trend: number; sources: Partial<Record<TrafficSource, number>> };
  publishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true },
    summary: { type: String, required: true, trim: true, maxlength: 240 },
    description: { type: String, required: true, maxlength: 10000 },
    category: { type: String, required: true, trim: true, lowercase: true },
    organizer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    team: {
      type: [
        {
          user: { type: Schema.Types.ObjectId, ref: "User", required: true },
          role: { type: String, enum: EVENT_TEAM_ROLES, required: true },
          addedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
          addedAt: { type: Date, default: Date.now },
          _id: false,
        },
      ],
      default: [],
    },
    startAt: { type: Date, required: true },
    endAt: { type: Date, default: null },
    registrationDeadline: { type: Date, default: null },
    mode: { type: String, enum: EVENT_MODES, required: true },
    venue: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 80 },
    eligibility: { type: String, trim: true, maxlength: 300 },
    teamSize: { type: String, trim: true, maxlength: 60 },
    fee: { type: String, trim: true, maxlength: 60 },
    prizes: { type: String, maxlength: 5000 },
    rules: { type: String, maxlength: 5000 },
    schedule: { type: String, maxlength: 5000 },
    registrationUrl: { type: String, trim: true, maxlength: 500 },
    contact: {
      email: { type: String, trim: true, maxlength: 254 },
      phone: { type: String, trim: true, maxlength: 30 },
      website: { type: String, trim: true, maxlength: 500 },
      facebook: { type: String, trim: true, maxlength: 500 },
    },
    speakers: {
      type: [{ name: { type: String, required: true, maxlength: 100 }, title: { type: String, maxlength: 150 } }],
      default: [],
    },
    sponsors: {
      type: [
        {
          name: { type: String, required: true, maxlength: 100 },
          website: { type: String, maxlength: 500 },
          tier: { type: String, enum: SPONSOR_TIERS, default: "partner" },
        },
      ],
      default: [],
    },
    faqs: {
      type: [{ question: { type: String, required: true, maxlength: 300 }, answer: { type: String, required: true, maxlength: 2000 } }],
      default: [],
    },
    coverImage: { type: { url: String, publicId: String }, default: null, _id: false },
    status: { type: String, enum: EVENT_STATUSES, default: "published" },
    moderation: {
      type: { reason: String, at: Date, by: { type: Schema.Types.ObjectId, ref: "User" }, fromBan: Boolean },
      default: null,
      _id: false,
    },
    removalRequest: {
      type: { kind: { type: String, enum: REMOVAL_KINDS, default: "delete" }, reason: { type: String, maxlength: 1000 }, at: Date },
      default: null,
      _id: false,
    },
    stats: {
      views: { type: Number, default: 0 },
      registrationClicks: { type: Number, default: 0 },
      favorites: { type: Number, default: 0 },
      trend: { type: Number, default: 0 },
      sources: { type: Object, default: {} },
    },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

eventSchema.index({ slug: 1 }, { unique: true });
eventSchema.index({ status: 1, startAt: 1 });
eventSchema.index({ status: 1, category: 1, startAt: 1 });
eventSchema.index({ status: 1, registrationDeadline: 1 });
eventSchema.index({ status: 1, "stats.views": -1 });
eventSchema.index({ status: 1, "stats.trend": -1 });
eventSchema.index({ organizer: 1, createdAt: -1 });
eventSchema.index({ "team.user": 1 });
eventSchema.index({ "removalRequest.at": 1 }, { sparse: true });
eventSchema.index(
  { title: "text", summary: "text", description: "text", venue: "text", city: "text" },
  { weights: { title: 10, summary: 5, venue: 2, city: 2, description: 1 }, name: "event_text" },
);

export const Event: Model<IEvent> = (models.Event as Model<IEvent>) || model<IEvent>("Event", eventSchema);
