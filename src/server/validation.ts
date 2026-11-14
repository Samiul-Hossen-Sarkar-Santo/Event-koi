/**
 * Input validation schemas (zod). Every server action parses its input through
 * one of these before touching the database, so only plain strings, numbers and
 * booleans ever reach a query.
 */
import { z } from "zod";
import {
  CATEGORY_ICONS,
  EVENT_MODES,
  EVENT_TEAM_ROLES,
  INQUIRY_STATUSES,
  LIMITS,
  REPORT_REASONS,
  SORTS,
  SPONSOR_TIERS,
  WHEN_FILTERS,
} from "@/lib/constants";
import { parseLocalDateTime } from "@/lib/datetime";

const httpUrl = z.url({ protocol: /^https?$/, message: "Enter a valid link starting with https://" }).max(500);
const optionalText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).optional().default("");
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .default("")
  .refine((v) => v === "" || httpUrl.safeParse(v).success, "Enter a valid link starting with https://");

/**
 * A person's display name. It is quoted in emails the site sends (for example the
 * confirmation email to an address the person typed in), so it must not be usable to
 * smuggle a link or a second line into them.
 */
const personName = z
  .string()
  .trim()
  .min(2, "Enter your name")
  .max(80)
  .refine((v) => !/[\r\n\t]|https?:|www\.|:\/\/|[<>]/i.test(v), "Enter your name without links or special symbols");

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(254));

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use at most 128 characters")
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Use at least one letter and one number");

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters")
  .max(30, "Use at most 30 characters")
  .regex(/^[a-z0-9_]+$/, "Use only letters, numbers and underscores")
  .refine((v) => !RESERVED_USERNAMES.has(v), "That username is reserved");

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "root",
  "support",
  "help",
  "eventkoi",
  "event_koi",
  "moderator",
  "staff",
  "system",
  "null",
  "undefined",
]);

/** HTML checkbox: present as "on" when ticked, absent when not. */
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

/* --------------------------------- Auth --------------------------------- */

export const signupSchema = z
  .object({
  name: personName,
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  confirm: z.string().optional().default(""),
  role: z.enum(["user", "organizer"]).default("user"),
  organization: optionalText(120),
  acceptTerms: checkbox.refine((v) => v, "You must accept the Terms and Privacy Policy to continue"),
  ageConfirm: checkbox.refine((v) => v, "Please confirm this to continue"),
  digest: checkbox,
  })
  .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(128),
  remember: checkbox,
});

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z
  .object({
    token: z.string().min(20).max(100),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const appealSchema = z.object({
  email: emailSchema,
  message: z.string().trim().min(20, "Please explain in at least 20 characters").max(LIMITS.appealMax),
});

/* -------------------------------- Profile -------------------------------- */

const tagList = z
  .string()
  .optional()
  .default("")
  .transform((v) =>
    Array.from(
      new Set(
        v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => s.slice(0, 40)),
      ),
    ).slice(0, 20),
  );

export const profileSchema = z.object({
  name: personName,
  bio: optionalText(LIMITS.bioMax),
  university: optionalText(120),
  organization: optionalText(120),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .default("")
    .refine((v) => v === "" || /^[+\d][\d\s-]{5,}$/.test(v), "Enter a valid phone number"),
  website: optionalUrl,
  skills: tagList,
  interests: tagList,
});

export const emailPrefsSchema = z.object({ activity: checkbox, digest: checkbox });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password"),
  confirm: z.string().refine((v) => v.trim().toUpperCase() === "DELETE", 'Type "DELETE" to confirm'),
  reason: optionalText(1000),
});

/* -------------------------------- Events -------------------------------- */

const localDate = (label: string) =>
  z
    .string()
    .trim()
    .optional()
    .default("")
    .transform((v, ctx) => {
      if (!v) return null;
      const d = parseLocalDateTime(v);
      if (!d) {
        ctx.addIssue({ code: "custom", message: `Enter a valid ${label}` });
        return z.NEVER;
      }
      return d;
    });

function jsonList<T extends z.ZodTypeAny>(item: T, max: number) {
  return z
    .string()
    .optional()
    .default("[]")
    .transform((v, ctx) => {
      try {
        const parsed = JSON.parse(v || "[]");
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        ctx.addIssue({ code: "custom", message: "Invalid list data" });
        return z.NEVER;
      }
    })
    .pipe(z.array(item).max(max, `Add at most ${max} items`));
}

export const eventSchema = z
  .object({
    title: z.string().trim().min(5, "Use at least 5 characters").max(LIMITS.titleMax),
    summary: z.string().trim().min(20, "Write at least 20 characters").max(LIMITS.summaryMax),
    description: z.string().trim().min(50, "Write at least 50 characters").max(LIMITS.descriptionMax),
    category: z.string().trim().toLowerCase().min(1, "Choose a category").max(60),
    startAt: localDate("start date and time"),
    endAt: localDate("end date and time"),
    registrationDeadline: localDate("registration deadline"),
    mode: z.enum(EVENT_MODES, { message: "Choose how the event happens" }),
    venue: optionalText(200),
    city: optionalText(80),
    eligibility: optionalText(300),
    teamSize: optionalText(60),
    fee: optionalText(60),
    prizes: optionalText(LIMITS.longTextMax),
    rules: optionalText(LIMITS.longTextMax),
    schedule: optionalText(LIMITS.longTextMax),
    registrationUrl: optionalUrl,
    contactEmail: z
      .string()
      .trim()
      .optional()
      .default("")
      .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email"),
    contactPhone: optionalText(30),
    contactWebsite: optionalUrl,
    contactFacebook: optionalUrl,
    speakers: jsonList(z.object({ name: z.string().trim().min(1).max(100), title: z.string().trim().max(150).default("") }), LIMITS.listMax),
    sponsors: jsonList(
      z.object({
        name: z.string().trim().min(1).max(100),
        website: z
          .string()
          .trim()
          .max(500)
          .default("")
          .refine((v) => v === "" || httpUrl.safeParse(v).success, "Sponsor links must start with https://"),
        tier: z.enum(SPONSOR_TIERS).default("partner"),
      }),
      LIMITS.listMax,
    ),
    faqs: jsonList(z.object({ question: z.string().trim().min(1).max(300), answer: z.string().trim().min(1).max(2000) }), LIMITS.listMax),
    publish: z.enum(["publish", "draft"]).default("publish"),
    removeCover: checkbox,
    confirmRights: checkbox,
  })
  .superRefine((d, ctx) => {
    if (!d.startAt) ctx.addIssue({ code: "custom", path: ["startAt"], message: "Choose when the event starts" });
    if (d.startAt && d.endAt && d.endAt <= d.startAt) ctx.addIssue({ code: "custom", path: ["endAt"], message: "End must be after the start" });
    if (d.startAt && d.registrationDeadline && d.registrationDeadline > (d.endAt ?? d.startAt))
      ctx.addIssue({ code: "custom", path: ["registrationDeadline"], message: "Deadline should be before the event ends" });
    if (d.mode !== "online" && !d.venue) ctx.addIssue({ code: "custom", path: ["venue"], message: "Add a venue for in-person events" });
  });
export type EventInput = z.output<typeof eventSchema>;

export const browseSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  category: z.string().trim().toLowerCase().max(60).optional().catch(undefined),
  mode: z.enum(EVENT_MODES).optional().catch(undefined),
  when: z.enum(WHEN_FILTERS).optional().catch(undefined),
  sort: z.enum(SORTS).optional().catch(undefined),
  open: z.enum(["1"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(500).optional().catch(undefined),
});
export type BrowseInput = z.output<typeof browseSchema>;

/* ------------------------------ Engagement ------------------------------ */

export const questionSchema = z.object({
  question: z.string().trim().min(10, "Write at least 10 characters").max(LIMITS.questionMax),
});

export const answerSchema = z.object({
  answer: z.string().trim().min(2, "Write an answer").max(LIMITS.answerMax),
  isPublic: checkbox,
});

export const inquirySchema = z.object({
  company: z
    .string()
    .trim()
    .min(2, "Enter the company or brand name")
    .max(120)
    .refine((v) => !/[\r\n\t]|https?:|www\.|:\/\/|[<>]/i.test(v), "Enter the company name without links or special symbols"),
  contactName: personName,
  email: emailSchema,
  phone: optionalText(30),
  message: z.string().trim().min(20, "Write at least 20 characters").max(LIMITS.inquiryMax),
  website: z.string().max(0).optional().default(""), // honeypot: must stay empty
});

export const inquiryStatusSchema = z.object({ status: z.enum(INQUIRY_STATUSES) });

export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS, { message: "Choose a reason" }),
  details: optionalText(LIMITS.reportDetailsMax),
});

export const contactSchema = z.object({
  name: personName,
  email: emailSchema,
  topic: z.enum(["general", "support", "organizer", "legal", "privacy", "partnership"]),
  message: z.string().trim().min(20, "Write at least 20 characters").max(3000),
  website: z.string().max(0).optional().default(""), // honeypot
});

/* --------------------------------- Admin --------------------------------- */

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  description: optionalText(200),
  icon: z.enum(CATEGORY_ICONS),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #f97316"),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(100),
  isActive: checkbox,
});

export const suggestCategorySchema = z.object({
  name: z.string().trim().min(2, "Enter a category name").max(60),
  description: optionalText(200),
});

export const userStatusSchema = z.object({
  status: z.enum(["active", "suspended", "banned"]),
  reason: optionalText(1000),
  days: z.coerce.number().int().min(0).max(365).optional().default(0),
});

export const restrictionsSchema = z.object({ canPost: checkbox, canAsk: checkbox, canReport: checkbox });

export const warnSchema = z.object({ reason: z.string().trim().min(5, "Explain the warning").max(1000) });

export const broadcastSchema = z.object({
  audience: z.enum(["all", "users", "organizers"]),
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(5).max(LIMITS.notificationBodyMax),
  link: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("")
    .refine((v) => v === "" || v.startsWith("/"), "Use a site path starting with /"),
  sendEmail: checkbox,
});

export const moderationSchema = z.object({ reason: optionalText(1000) });

export const resolveReportSchema = z.object({
  status: z.enum(["resolved", "dismissed"]),
  note: optionalText(1000),
});

export const removalRequestSchema = z.object({
  kind: z.enum(["unpublish", "delete"]),
  reason: z.string().trim().min(10, "Tell the admins in a sentence why").max(1000, "Keep it under 1000 characters"),
});

export const deletionDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  response: optionalText(1000),
});

export const appealDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  response: optionalText(2000),
});

export const teamAddSchema = z.object({
  member: z.string().trim().min(2, "Enter a username or email").max(254),
  role: z.enum(EVENT_TEAM_ROLES),
});

export const teamRoleSchema = z.object({ role: z.enum(EVENT_TEAM_ROLES) });

export const teamTransferSchema = z.object({
  confirm: z.string().trim().refine((v) => v.toUpperCase() === "HAND OVER", { message: "Type HAND OVER to confirm" }),
});
