/**
 * Checks the configuration for mistakes that are easy to make and expensive to
 * discover after launch. Pure (reads only the values passed in), so it is used
 * both at server start (see src/instrumentation.ts) and by `npm run preflight`.
 */
export type ConfigIssue = { level: "error" | "warning"; key: string; message: string };

const PLACEHOLDER = /example\.(com|org)|yourdomain|localhost|127\.0\.0\.1/i;

export function checkLaunchConfig(env: Record<string, string | undefined> = process.env): ConfigIssue[] {
  const v = (k: string) => (env[k] ?? "").trim();
  const issues: ConfigIssue[] = [];
  const error = (key: string, message: string) => issues.push({ level: "error", key, message });
  const warning = (key: string, message: string) => issues.push({ level: "warning", key, message });

  // Site address
  const appUrl = v("APP_URL");
  if (!appUrl) error("APP_URL", "Not set. Emails, share links and the sitemap would all point to http://localhost:3000.");
  else if (!/^https:\/\//i.test(appUrl)) error("APP_URL", "Must start with https:// (the sign-in cookie only works over HTTPS in production).");
  else if (PLACEHOLDER.test(appUrl)) error("APP_URL", "Still a placeholder. Use the real address of the site.");
  else if (appUrl.endsWith("/")) warning("APP_URL", "Remove the trailing slash.");

  // Database
  const mongo = v("MONGODB_URI");
  if (!mongo) error("MONGODB_URI", "Not set.");
  else if (/localhost|127\.0\.0\.1/.test(mongo)) error("MONGODB_URI", "Points at this computer. Use the MongoDB Atlas connection string.");
  else {
    const m = /^mongodb(?:\+srv)?:\/\/([^:@/]+):([^@/]+)@[^/]+\/?([^?]*)/.exec(mongo);
    if (!m) warning("MONGODB_URI", "Could not find a username and password in the connection string.");
    else {
      if (decodeURIComponent(m[2]).length < 16) warning("MONGODB_URI", "The database password is short. Atlas accepts connections from anywhere, so use a long random password (20+ characters).");
      if (!m[3]) warning("MONGODB_URI", 'No database name before the "?". Data would go to the default "test" database.');
    }
  }

  // Who runs the site (printed in the legal pages and every email)
  const contact = v("CONTACT_EMAIL");
  if (!contact || PLACEHOLDER.test(contact)) error("CONTACT_EMAIL", "Set a real address you read. It is printed in the Terms, Privacy Policy and contact page, and receives the contact form.");
  if (!v("OPERATOR_NAME") || v("OPERATOR_NAME") === "Event Koi") warning("OPERATOR_NAME", "The legal pages should name the real person or organisation that runs the site.");

  // Email
  if (!v("SMTP_HOST") || !v("SMTP_USER") || !v("SMTP_PASS")) {
    error("SMTP_HOST", "Email is not fully set up (SMTP_HOST, SMTP_USER, SMTP_PASS). Nobody could confirm their address or reset a password, so no organizer could post.");
  }
  const from = v("EMAIL_FROM");
  if (!from || PLACEHOLDER.test(from)) error("EMAIL_FROM", "Set the sender you verified with your email provider. A placeholder sender is rejected or lands in spam.");

  // Images
  const hasCloudinary = Boolean(v("CLOUDINARY_URL") || (v("CLOUDINARY_CLOUD_NAME") && v("CLOUDINARY_API_KEY") && v("CLOUDINARY_API_SECRET")));
  const storage = v("STORAGE_PROVIDER");
  if (storage === "local") warning("STORAGE_PROVIDER", '"local" keeps uploads on the server disk. Vercel and Render (free) wipe that disk on every deploy.');
  else if (!hasCloudinary) error("CLOUDINARY_URL", "Not set. Cover image and profile photo uploads are refused in production without it.");

  // Optional extras
  const ipHeader = v("TRUSTED_IP_HEADER");
  if (ipHeader && !/^[a-z0-9-]+$/i.test(ipHeader)) error("TRUSTED_IP_HEADER", "Should be a single header name such as cf-connecting-ip.");
  if (ipHeader && /^x-forwarded-for$/i.test(ipHeader)) warning("TRUSTED_IP_HEADER", "X-Forwarded-For can be forged by visitors on most hosts. Leave this empty unless your own proxy overwrites it.");
  if (v("BRIGHTDATA_API_TOKEN")) warning("BRIGHTDATA_API_TOKEN", `Facebook imports are billed per record. They are capped at ${v("BRIGHTDATA_DAILY_LIMIT") || "40"} a day (BRIGHTDATA_DAILY_LIMIT); set a spending limit in Bright Data too.`);

  return issues;
}
