import "server-only";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  APP_URL: z.string().url().default("http://localhost:3000"),

  STORAGE_PROVIDER: z.enum(["cloudinary", "local"]).optional(),
  CLOUDINARY_URL: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default("Event Koi <no-reply@localhost>"),

  CONTACT_EMAIL: z.string().email().default("support@example.com"),
  OPERATOR_NAME: z.string().default("Event Koi"),
  OPERATOR_LOCATION: z.string().default("Dhaka, Bangladesh"),

  TRUSTED_IP_HEADER: z.string().optional(),
  CF_ANALYTICS_TOKEN: z.string().optional(),
  /** Optional. Lets organizers import public Facebook events (Bright Data "Facebook events" scraper). */
  BRIGHTDATA_API_TOKEN: z.string().optional(),
  /** Ceiling on paid Facebook imports per day, across all organizers. */
  BRIGHTDATA_DAILY_LIMIT: z.coerce.number().int().min(0).default(40),
  /** Your email provider's daily sending allowance (Brevo's free plan: 300). */
  EMAIL_DAILY_LIMIT: z.coerce.number().int().min(0).default(300),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

/**
 * Validated environment. Parsed lazily so that `next build` does not need
 * production secrets; the first request that needs them fails loudly instead.
 */
export function env(): Env {
  if (cached) return cached;
  // Treat empty values (e.g. "STORAGE_PROVIDER=" copied from .env.example) as not set.
  const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== undefined && v.trim() !== ""));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** Public, non-secret settings that pages may render. Never throws. */
export function publicSettings() {
  return {
    appUrl: (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, ""),
    contactEmail: process.env.CONTACT_EMAIL || "support@example.com",
    operatorName: process.env.OPERATOR_NAME || "Event Koi",
    operatorLocation: process.env.OPERATOR_LOCATION || "Dhaka, Bangladesh",
    cfAnalyticsToken: process.env.CF_ANALYTICS_TOKEN || "",
  };
}

export const isProduction = () => process.env.NODE_ENV === "production";
