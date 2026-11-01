/** Data transfer types shared between server and client components. */
import type {
  AccountStatus,
  AppealStatus,
  EventMode,
  EventStatus,
  InquiryStatus,
  QuestionStatus,
  RemovalKind,
  ReportReason,
  ReportStatus,
  Role,
  SponsorTier,
} from "./constants";

export type SessionUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  emailVerified: boolean;
  avatarUrl: string | null;
  organization: string | null;
  restrictions: { canPost: boolean; canAsk: boolean; canReport: boolean };
};

export type CategoryDTO = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  sortOrder: number;
  status: "approved" | "pending" | "rejected";
  isActive: boolean;
  eventCount?: number;
};

export type OrganizerSummary = {
  id: string;
  name: string;
  username: string;
  organization: string | null;
  avatarUrl: string | null;
};

export type EventCardDTO = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  startAt: Date;
  endAt: Date | null;
  registrationDeadline: Date | null;
  mode: EventMode;
  venue: string;
  city: string;
  fee: string;
  coverUrl: string | null;
  status: EventStatus;
  organizer: OrganizerSummary;
  /** Public counters. Registration clicks are private to the organizer (see OrganizerEventDTO). */
  stats: { views: number; favorites: number };
  /** What the organizer asked an admin to do with this event, if anything. */
  removalRequest: { kind: RemovalKind; reason: string; at: Date } | null;
  /** First time the event was published. Organizers can unpublish on their own within 24 hours of it. */
  publishedAt: Date | null;
  createdAt: Date;
};

/** An event as its organizer sees it, with private counters. */
export type OrganizerEventDTO = EventCardDTO & { registrationClicks: number; myRole: "owner" | "admin" | "moderator" };

/** One saved edit of an event, for moderators. */
export type EventRevisionDTO = {
  id: string;
  at: Date;
  editor: { id: string; name: string; username: string } | null;
  changes: { field: string; before: string; after: string }[];
};

export type EventDetailDTO = EventCardDTO & {
  description: string;
  eligibility: string;
  teamSize: string;
  prizes: string;
  rules: string;
  schedule: string;
  registrationUrl: string;
  contact: { email: string; phone: string; website: string; facebook: string };
  speakers: { name: string; title: string }[];
  sponsors: { name: string; website: string; tier: SponsorTier }[];
  faqs: { question: string; answer: string }[];
  moderationReason: string | null;
  updatedAt: Date;
};

export type PublicQuestionDTO = {
  id: string;
  question: string;
  answer: string;
  askerName: string;
  answeredAt: Date | null;
};

export type OrganizerQuestionDTO = PublicQuestionDTO & {
  status: QuestionStatus;
  isPublic: boolean;
  createdAt: Date;
  event: { id: string; title: string; slug: string };
};

export type InquiryDTO = {
  id: string;
  company: string;
  contactName: string;
  email: string;
  phone: string;
  message: string;
  status: InquiryStatus;
  createdAt: Date;
  event: { id: string; title: string; slug: string };
};

export type NotificationDTO = {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  readAt: Date | null;
  createdAt: Date;
};

export type ProfileDTO = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  emailVerified: boolean;
  avatarUrl: string | null;
  bio: string;
  university: string;
  organization: string;
  phone: string;
  website: string;
  skills: string[];
  interests: string[];
  emailPrefs: { activity: boolean; digest: boolean };
  /** Set while an admin reviews this person's request to delete their account. */
  deletionRequestedAt: Date | null;
  createdAt: Date;
};

export type AdminUserDTO = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  status: AccountStatus;
  statusReason: string;
  statusUntil: Date | null;
  emailVerified: boolean;
  warningsCount: number;
  restrictions: { canPost: boolean; canAsk: boolean; canReport: boolean };
  createdAt: Date;
  lastLoginAt: Date | null;
};

export type ReportDTO = {
  id: string;
  targetType: "event" | "user" | "question";
  targetId: string;
  targetLabel: string;
  targetLink: string | null;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolutionNote: string;
  reporter: { id: string; name: string; username: string } | null;
  createdAt: Date;
  handledAt: Date | null;
};

export type AppealDTO = {
  id: string;
  user: { id: string; name: string; username: string; email: string; status: AccountStatus; statusReason: string };
  message: string;
  status: AppealStatus;
  response: string;
  createdAt: Date;
};

export type AuditDTO = {
  id: string;
  action: string;
  summary: string;
  actor: { id: string; name: string; username: string } | null;
  targetType: string;
  targetId: string | null;
  ip: string;
  createdAt: Date;
};

export type Paginated<T> = { items: T[]; total: number; page: number; pageSize: number; totalPages: number };
