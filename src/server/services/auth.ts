import "server-only";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { User, type IUser } from "../models/user";
import { Appeal, Token } from "../models/misc";
import { AppError } from "../errors";
import { getDummyHash, hashPassword, randomToken, sha256, verifyPassword } from "../auth/crypto";
import { sendMail } from "../email/mailer";
import { emails } from "../email/templates";
import { siteConfig } from "@/config/site";
import { audit } from "./audit";
import { formatDateTime } from "@/lib/datetime";

const VERIFY_TTL_MS = 48 * 3600_000;
const RESET_TTL_MS = 3600_000;

export type SignupInput = {
  name: string;
  username: string;
  email: string;
  password: string;
  role: "user" | "organizer";
  organization: string;
  digest: boolean;
  locale?: "en" | "bn";
};

export async function registerUser(input: SignupInput): Promise<IUser> {
  await connectDB();
  const [emailTaken, usernameTaken] = await Promise.all([
    User.exists({ email: input.email }),
    User.exists({ username: input.username }),
  ]);
  const fieldErrors: Record<string, string> = {};
  if (emailTaken) fieldErrors.email = "An account with this email already exists. Try signing in instead.";
  if (usernameTaken) fieldErrors.username = "That username is taken";
  if (Object.keys(fieldErrors).length) throw new AppError("Please fix the highlighted fields.", "CONFLICT", fieldErrors);

  try {
    const user = await User.create({
      name: input.name,
      username: input.username,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: input.role,
      locale: input.locale ?? "en",
      organization: input.role === "organizer" ? input.organization || undefined : undefined,
      emailPrefs: { activity: true, digest: input.digest },
      terms: { version: siteConfig.legalVersion, acceptedAt: new Date(), ageConfirmed: true },
    });
    await sendVerificationEmail(user);
    return user;
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code: number }).code === 11000) {
      throw new AppError("That email or username was just taken. Please try another.", "CONFLICT");
    }
    throw err;
  }
}

async function issueToken(userId: Types.ObjectId, type: "verify_email" | "reset_password", ttlMs: number) {
  await Token.deleteMany({ user: userId, type });
  const token = randomToken(32);
  await Token.create({ user: userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlMs) });
  return token;
}

async function consumeToken(token: string, type: "verify_email" | "reset_password") {
  const doc = await Token.findOneAndDelete({ tokenHash: sha256(token), type, expiresAt: { $gt: new Date() } }).lean();
  return doc;
}

export async function sendVerificationEmail(user: Pick<IUser, "_id" | "email" | "name" | "emailVerifiedAt"> & { locale?: "en" | "bn" }) {
  if (user.emailVerifiedAt) return;
  const token = await issueToken(user._id, "verify_email", VERIFY_TTL_MS);
  await sendMail(emails.verifyEmail(user.email, user.name, token, user.locale ?? "en"));
}

export async function verifyEmailToken(token: string): Promise<boolean> {
  await connectDB();
  const doc = await consumeToken(token, "verify_email");
  if (!doc) return false;
  await User.updateOne({ _id: doc.user, emailVerifiedAt: null }, { $set: { emailVerifiedAt: new Date() } });
  return true;
}

/**
 * Check credentials. Uses one generic message for unknown email and wrong password,
 * and spends the same bcrypt time either way, so the form does not reveal which emails exist.
 */
export async function authenticate(email: string, password: string): Promise<IUser> {
  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = user ? await verifyPassword(password, user.passwordHash) : await verifyPassword(password, await getDummyHash()).then(() => false);
  if (!user || !ok) throw new AppError("Incorrect email or password.", "UNAUTHORIZED");

  if (user.status === "banned") {
    throw new AppError("This account has been banned. If you think this is a mistake, you can submit an appeal.", "FORBIDDEN");
  }
  if (user.status === "suspended") {
    if (user.statusUntil && user.statusUntil <= new Date()) {
      user.status = "active";
      user.statusUntil = null;
    } else {
      if (user.statusUntil) {
        const date = formatDateTime(user.statusUntil);
        throw new AppError(`This account is suspended until ${date}. You can submit an appeal if you think this is a mistake.`, "FORBIDDEN");
      }
      throw new AppError("This account is suspended. You can submit an appeal if you think this is a mistake.", "FORBIDDEN");
    }
  }
  user.lastLoginAt = new Date();
  await user.save();
  return user;
}

export async function requestPasswordReset(email: string) {
  await connectDB();
  const user = await User.findOne({ email }).select("_id email status locale").lean();
  // Same response whether or not the account exists.
  if (!user || user.status === "banned") return;
  const token = await issueToken(user._id, "reset_password", RESET_TTL_MS);
  await sendMail(emails.resetPassword(user.email, token, user.locale ?? "en"));
}

export async function resetPasswordWithToken(token: string, newPassword: string): Promise<IUser> {
  await connectDB();
  const doc = await consumeToken(token, "reset_password");
  if (!doc) throw new AppError("This reset link is invalid or has expired. Please request a new one.");
  const user = await User.findById(doc.user);
  if (!user) throw new AppError("This reset link is invalid or has expired. Please request a new one.");
  user.passwordHash = await hashPassword(newPassword);
  // Clicking the emailed link proves ownership of the address.
  if (!user.emailVerifiedAt) user.emailVerifiedAt = new Date();
  await user.save();
  await sendMail(emails.passwordChanged(user.email, user.locale ?? "en"));
  await audit({ actorId: String(user._id), action: "auth.password_reset", summary: "Password reset via email link", targetType: "User", targetId: String(user._id) });
  return user;
}

export async function changePassword(userId: string, current: string, next: string) {
  await connectDB();
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new AppError("Account not found.", "NOT_FOUND");
  if (!(await verifyPassword(current, user.passwordHash))) {
    throw new AppError("Your current password is incorrect.", "BAD_REQUEST", { current: "Incorrect password" });
  }
  user.passwordHash = await hashPassword(next);
  await user.save();
  await sendMail(emails.passwordChanged(user.email, user.locale ?? "en"));
}

/** Ban/suspension appeal. Responds the same way whatever the account state, to avoid revealing it. */
export async function submitAppeal(email: string, message: string) {
  await connectDB();
  const user = await User.findOne({ email }).select("_id email status").lean();
  if (!user || user.status === "active") return;
  const pending = await Appeal.exists({ user: user._id, status: "pending" });
  if (pending) return;
  await Appeal.create({ user: user._id, email: user.email, message });
  await audit({ actorId: null, action: "appeal.submitted", summary: `Appeal submitted for ${user.email}`, targetType: "User", targetId: String(user._id) });
}
