/**
 * Launch preflight: checks the production settings and that every service answers.
 *
 *   npm run preflight                          (reads .env.local / .env / the environment)
 *   npm run preflight -- --send-test you@x.com (also sends a real test email)
 *   npm run preflight -- --live                (also checks the deployed site at APP_URL)
 *
 * Run it with the PRODUCTION values (for example a temporary .env.local, or your
 * host's "pull environment" command). Nothing is changed in the database.
 * Exits with code 1 if anything must be fixed before launch.
 */
import "./_env";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import { v2 as cloudinary } from "cloudinary";
import { arg } from "./_env";
import { checkLaunchConfig } from "../src/server/launch-check";

let failed = 0;
let warned = 0;
const ok = (msg: string) => console.log(`  OK    ${msg}`);
const warn = (msg: string) => (warned++, console.log(`  WARN  ${msg}`));
const fail = (msg: string) => (failed++, console.log(`  FAIL  ${msg}`));
const section = (title: string) => console.log(`\n${title}`);
const reason = (err: unknown) => (err instanceof Error ? err.message : String(err)).split("\n")[0].slice(0, 200);

async function main() {
  section("Settings");
  const issues = checkLaunchConfig(process.env);
  for (const i of issues) (i.level === "error" ? fail : warn)(`${i.key}: ${i.message}`);
  if (!issues.length) ok("All required settings are present and none is a placeholder.");

  section("Database");
  if (!process.env.MONGODB_URI) fail("MONGODB_URI is not set, so the database was not checked.");
  else {
    try {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
      const db = mongoose.connection.db!;
      await db.admin().ping();
      ok(`Connected to database "${db.databaseName}".`);
      const [admins, categories, events] = await Promise.all([
        db.collection("users").countDocuments({ role: "admin", status: "active" }),
        db.collection("categories").countDocuments({}),
        db.collection("events").countDocuments({ status: "published" }),
      ]);
      if (admins) ok(`${admins} admin account${admins === 1 ? "" : "s"}.`);
      else fail("No admin account yet. Run: npm run create-admin -- --email you@example.com --name \"Your Name\" --username yourname");
      if (categories) ok(`${categories} categories.`);
      else fail("No categories yet. Run: npm run seed");
      if (events >= 30) ok(`${events} published events.`);
      else warn(`${events} published events. Aim for 30 to 50 real ones before you announce the site.`);
    } catch (err) {
      fail(`Could not connect: ${reason(err)}`);
    } finally {
      await mongoose.disconnect().catch(() => undefined);
    }
  }

  section("Email");
  if (!process.env.SMTP_HOST) fail("SMTP_HOST is not set, so email was not checked.");
  else {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      connectionTimeout: 10_000,
    });
    try {
      await transport.verify();
      ok("The email server accepted the login.");
      const to = arg("send-test");
      if (to) {
        await transport.sendMail({
          from: process.env.EMAIL_FROM,
          to,
          subject: "Event Koi test email",
          text: "If you can read this in your inbox (not spam), email is working. Check that the sender shows the name and address you expect.",
        });
        ok(`Test email sent to ${to}. Check that it arrived in the inbox, not spam.`);
      } else warn("No test email sent. Add: -- --send-test you@example.com");
    } catch (err) {
      fail(`Email server refused: ${reason(err)}`);
    } finally {
      transport.close();
    }
  }

  section("Images");
  if (process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME) {
    try {
      if (process.env.CLOUDINARY_URL) cloudinary.config({ secure: true });
      else cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
      await cloudinary.api.ping();
      ok("Cloudinary accepted the credentials.");
    } catch (err) {
      fail(`Cloudinary refused: ${reason((err as { error?: unknown })?.error ?? err)}`);
    }
  } else if (process.env.STORAGE_PROVIDER !== "local") fail("Cloudinary is not set, so image uploads were not checked.");

  if (process.argv.includes("--live")) {
    section("Live site");
    const base = (process.env.APP_URL || "").replace(/\/$/, "");
    try {
      const health = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(60_000) });
      const body = (await health.json().catch(() => null)) as { ok?: boolean } | null;
      if (health.ok && body?.ok) ok("/api/health reports the site and database are up.");
      else fail(`/api/health answered ${health.status}.`);
      const home = await fetch(`${base}/`, { signal: AbortSignal.timeout(60_000), redirect: "manual" });
      const need = ["content-security-policy", "strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy"];
      const missing = need.filter((h) => !home.headers.get(h));
      if (missing.length) fail(`Security headers missing on the home page: ${missing.join(", ")}`);
      else ok("Security headers are present.");
      if (home.headers.get("x-powered-by")) warn("The X-Powered-By header is exposed.");
      for (const p of ["/robots.txt", "/sitemap.xml", "/events"]) {
        const r = await fetch(`${base}${p}`, { signal: AbortSignal.timeout(60_000) });
        if (r.ok) ok(`${p} loads.`);
        else fail(`${p} answered ${r.status}.`);
      }
      const plain = await fetch(base.replace(/^https:/, "http:"), { redirect: "manual", signal: AbortSignal.timeout(30_000) }).catch(() => null);
      if (plain && plain.status >= 300 && plain.status < 400 && /^https:/.test(plain.headers.get("location") ?? "")) ok("Plain http redirects to https.");
      else warn("Could not confirm that plain http redirects to https.");
    } catch (err) {
      fail(`Could not reach ${base}: ${reason(err)}`);
    }
  }

  console.log(`\n${failed ? `${failed} thing${failed === 1 ? "" : "s"} to fix before launch` : "Nothing blocking launch"}${warned ? `, ${warned} to review` : ""}.`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
