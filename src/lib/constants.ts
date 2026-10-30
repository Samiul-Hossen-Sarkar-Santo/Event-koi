/** Shared constants. Safe for client and server. */

export const ROLES = ["user", "organizer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ACCOUNT_STATUSES = ["active", "suspended", "banned"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const EVENT_STATUSES = ["draft", "published", "suspended"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const EVENT_MODES = ["in_person", "online", "hybrid"] as const;
export type EventMode = (typeof EVENT_MODES)[number];
export const EVENT_MODE_LABELS: Record<EventMode, string> = {
  in_person: "In person",
  online: "Online",
  hybrid: "Hybrid",
};

export const SPONSOR_TIERS = ["title", "gold", "silver", "bronze", "partner"] as const;
export type SponsorTier = (typeof SPONSOR_TIERS)[number];

export const QUESTION_STATUSES = ["pending", "answered", "archived"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export const INQUIRY_STATUSES = ["new", "contacted", "accepted", "declined", "archived"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  accepted: "Accepted",
  declined: "Declined",
  archived: "Archived",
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
  spam: "Spam",
  scam_or_fraud: "Scam or fraud",
  misleading: "Misleading or false information",
  inappropriate: "Inappropriate or offensive content",
  harassment: "Harassment or hate",
  copyright: "Copyright or trademark violation",
  duplicate: "Duplicate listing",
  other: "Something else",
};

export const REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const APPEAL_STATUSES = ["pending", "approved", "rejected"] as const;
export type AppealStatus = (typeof APPEAL_STATUSES)[number];

export const WHEN_FILTERS = ["upcoming", "this_week", "this_month", "past"] as const;
export type WhenFilter = (typeof WHEN_FILTERS)[number];
export const WHEN_LABELS: Record<WhenFilter, string> = {
  upcoming: "Upcoming",
  this_week: "Next 7 days",
  this_month: "Next 30 days",
  past: "Past events",
};

export const SORTS = ["soonest", "newest", "deadline", "popular"] as const;
export type SortOption = (typeof SORTS)[number];
export const SORT_LABELS: Record<SortOption, string> = {
  soonest: "Happening soonest",
  newest: "Recently added",
  deadline: "Registration closing soon",
  popular: "Most popular",
};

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
