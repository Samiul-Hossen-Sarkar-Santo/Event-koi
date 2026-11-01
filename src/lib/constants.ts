/** Shared constants. Safe for client and server. Labels are English keys; render them with t(). */
import { msg } from "@/i18n/translate";

export const ROLES = ["user", "organizer", "admin"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  user: msg("User"),
  organizer: msg("Organizer"),
  admin: msg("Admin"),
};

export const ACCOUNT_STATUSES = ["active", "suspended", "banned"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  active: msg("Active"),
  suspended: msg("Suspended"),
  banned: msg("Banned"),
};

export const EVENT_STATUSES = ["draft", "published", "suspended"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];
export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  draft: msg("Draft"),
  published: msg("Published"),
  suspended: msg("Suspended"),
};

export const EVENT_MODES = ["in_person", "online", "hybrid"] as const;
export type EventMode = (typeof EVENT_MODES)[number];
export const EVENT_MODE_LABELS: Record<EventMode, string> = {
  in_person: msg("In person"),
  online: msg("Online"),
  hybrid: msg("Hybrid"),
};

export const SPONSOR_TIERS = ["title", "gold", "silver", "bronze", "partner"] as const;
export type SponsorTier = (typeof SPONSOR_TIERS)[number];
export const SPONSOR_TIER_LABELS: Record<SponsorTier, string> = {
  title: msg("Title sponsor"),
  gold: msg("Gold"),
  silver: msg("Silver"),
  bronze: msg("Bronze"),
  partner: msg("Partner"),
};

export const QUESTION_STATUSES = ["pending", "answered", "archived"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];
export const QUESTION_STATUS_LABELS: Record<QuestionStatus, string> = {
  pending: msg("Pending"),
  answered: msg("Answered"),
  archived: msg("Archived"),
};

export const INQUIRY_STATUSES = ["new", "contacted", "accepted", "declined", "archived"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: msg("New"),
  contacted: msg("Contacted"),
  accepted: msg("Accepted"),
  declined: msg("Declined"),
  archived: msg("Archived"),
};

export const REPORT_REASONS = [
  "spam",
  "scam_or_fraud",
  "misleading",
  "inappropriate",
  "harassment",
  "copyright",
  "duplicate",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: msg("Spam"),
  scam_or_fraud: msg("Scam or fraud"),
  misleading: msg("Misleading or false information"),
  inappropriate: msg("Inappropriate or offensive content"),
  harassment: msg("Harassment or hate"),
  copyright: msg("Copyright or trademark violation"),
  duplicate: msg("Duplicate listing"),
  other: msg("Something else"),
};

export const REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: msg("Open"),
  resolved: msg("Resolved"),
  dismissed: msg("Dismissed"),
};

export const APPEAL_STATUSES = ["pending", "approved", "rejected"] as const;
export type AppealStatus = (typeof APPEAL_STATUSES)[number];
export const APPEAL_STATUS_LABELS: Record<AppealStatus, string> = {
  pending: msg("Pending"),
  approved: msg("Approved"),
  rejected: msg("Rejected"),
};

export const WHEN_FILTERS = ["upcoming", "this_week", "this_month", "past"] as const;
export type WhenFilter = (typeof WHEN_FILTERS)[number];
export const WHEN_LABELS: Record<WhenFilter, string> = {
  upcoming: msg("Upcoming"),
  this_week: msg("Next 7 days"),
  this_month: msg("Next 30 days"),
  past: msg("Past events"),
};

export const SORTS = ["soonest", "trending", "newest", "deadline", "popular", "most_viewed"] as const;
export type SortOption = (typeof SORTS)[number];
export const SORT_LABELS: Record<SortOption, string> = {
  soonest: msg("Happening soonest"),
  newest: msg("Recently added"),
  deadline: msg("Registration closing soon"),
  trending: msg("Trending this week"),
  popular: msg("Most popular"),
  most_viewed: msg("Most viewed"),
};

/** Organizers may unpublish an event on their own only this long after it was first published. */
export const UNPUBLISH_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Where an event's visitors came from (organizers see totals per source). */
export const TRAFFIC_SOURCES = ["facebook", "whatsapp", "google", "linkedin", "eventkoi", "other", "direct"] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];
export const TRAFFIC_SOURCE_LABELS: Record<TrafficSource, string> = {
  facebook: msg("Facebook and Messenger"),
  whatsapp: msg("WhatsApp"),
  google: msg("Google and other search"),
  linkedin: msg("LinkedIn"),
  eventkoi: msg("Browsing Event Koi"),
  other: msg("Other websites"),
  direct: msg("Direct, apps or unknown"),
};

/**
 * "Trending" uses an exponentially decaying view score: each view adds
 * e^((time - TREND_EPOCH) / TREND_TAU). Sorting by the stored sum ranks events by
 * recent activity, with a view from a week ago worth about a third of one today.
 */
export const TREND_EPOCH_MS = Date.UTC(2026, 0, 1);
export const TREND_TAU_MS = 7 * 24 * 60 * 60 * 1000;

export const REMOVAL_KINDS = ["unpublish", "delete"] as const;
export type RemovalKind = (typeof REMOVAL_KINDS)[number];

/** Names of event form fields, used in the edit history and admin notifications. */
export const EVENT_FIELD_LABELS: Record<string, string> = {
  title: msg("Event title"),
  summary: msg("Short summary"),
  description: msg("Full description"),
  category: msg("Category"),
  startAt: msg("Starts"),
  endAt: msg("Ends"),
  registrationDeadline: msg("Registration deadline"),
  mode: msg("Format"),
  venue: msg("Venue"),
  city: msg("City"),
  eligibility: msg("Eligibility"),
  teamSize: msg("Team size"),
  fee: msg("Fee"),
  prizes: msg("Prizes"),
  rules: msg("Rules"),
  schedule: msg("Schedule"),
  registrationUrl: msg("Registration link"),
  contact: msg("Public contact details"),
  speakers: msg("Speakers and judges"),
  sponsors: msg("Sponsors and partners"),
  faqs: msg("FAQs"),
  coverImage: msg("Cover image"),
  status: msg("Status"),
};

/** Roles a co-organizer can have on one event. The owner is stored separately (Event.organizer). */
export const EVENT_TEAM_ROLES = ["admin", "moderator"] as const;
export type EventTeamRole = (typeof EVENT_TEAM_ROLES)[number];

export const LIMITS = {
  eventsPerPage: 12,
  adminPageSize: 25,
  titleMax: 140,
  summaryMax: 240,
  descriptionMax: 10000,
  longTextMax: 5000,
  listMax: 20,
  coverMaxBytes: 4 * 1024 * 1024,
  avatarMaxBytes: 2 * 1024 * 1024,
  bioMax: 500,
  questionMax: 1000,
  answerMax: 2000,
  inquiryMax: 2000,
  reportDetailsMax: 1000,
  appealMax: 2000,
  notificationBodyMax: 2000,
  teamMax: 10,
} as const;

/** Lucide icon keys allowed for categories. Mapped to components in components/events/category-icon.tsx. */
export const CATEGORY_ICONS = [
  "code",
  "terminal",
  "briefcase",
  "help-circle",
  "medal",
  "flask",
  "mic",
  "bot",
  "wrench",
  "presentation",
  "users",
  "music",
  "trophy",
  "graduation-cap",
  "camera",
  "globe",
  "gamepad",
  "palette",
  "lightbulb",
  "calendar",
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];
