/**
 * Create an admin account, or promote an existing account to admin.
 *
 *   npm run create-admin -- --email you@example.com --name "Your Name" --username yourname
 *
 * A strong random password is generated and printed once. Sign in and change it
 * from Settings straight away. Admin accounts can only be created this way.
 */
import "./_env";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { connectDB } from "../src/server/db";
import { User } from "../src/server/models/user";
import { hashPassword } from "../src/server/auth/crypto";
import { ensureDefaultCategories } from "../src/server/services/categories";
import { siteConfig } from "../src/config/site";
import { arg } from "./_env";

async function main() {
  const email = arg("email")?.toLowerCase().trim();
  const name = arg("name")?.trim();
  const username = arg("username")?.toLowerCase().trim();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error(
      "Pass --email you@example.com\n  In PowerShell, quote the separator so npm passes the flags through:\n  npm run create-admin '--' --email you@example.com --name \"Your Name\" --username yourname",
    );

  await connectDB();
  await ensureDefaultCategories();

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "admin";
    existing.status = "active";
    if (!existing.emailVerifiedAt) existing.emailVerifiedAt = new Date();
    await existing.save();
    console.log(`\n✔ ${email} (@${existing.username}) is now an admin. Their password is unchanged.\n`);
    return;
  }

  if (!name || !username) throw new Error('For a new account also pass --name "Your Name" --username yourname');
  if (!/^[a-z0-9_]{3,30}$/.test(username)) throw new Error("Username must be 3-30 letters, numbers or underscores");
  if (await User.exists({ username })) throw new Error("That username is taken");

  const password = randomBytes(12).toString("base64url") + "9a";
  await User.create({
    name,
    username,
    email,
    passwordHash: await hashPassword(password),
    role: "admin",
    emailVerifiedAt: new Date(),
    terms: { version: siteConfig.legalVersion, acceptedAt: new Date(), ageConfirmed: true },
  });
  console.log("\n✔ Admin account created");
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log("\n  Sign in and change this password from Settings right away. It will not be shown again.\n");
}

main()
  .catch((err) => {
    console.error(`\n✖ ${err instanceof Error ? err.message : err}\n`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
