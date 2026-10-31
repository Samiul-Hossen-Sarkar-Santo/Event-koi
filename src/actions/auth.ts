"use server";

import { redirect } from "next/navigation";
import { createSession, destroyAllSessions, destroyCurrentSession, getCurrentUser } from "@/server/auth/session";
import { authenticate, registerUser, requestPasswordReset, resetPasswordWithToken, sendVerificationEmail, submitAppeal } from "@/server/services/auth";
import { enforceRateLimit, hitRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { getRequestMeta } from "@/server/security/request";
import { appealSchema, forgotSchema, loginSchema, resetSchema, signupSchema } from "@/server/validation";
import { toActionError, type ActionResult } from "@/server/errors";
import { audit } from "@/server/services/audit";
import { connectDB } from "@/server/db";
import { User } from "@/server/models/user";
import { parseForm, safeNext } from "./helpers";
import { getRequestLang } from "@/i18n/server";

export async function signupAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  let next = "/dashboard?welcome=1";
  try {
    const meta = await getRequestMeta();
    await enforceRateLimit(`signup:ip:${meta.ip}`, ...RATE_LIMITS.signupPerIp, "Too many sign-ups from this network. Please try again later.");
    const data = parseForm(signupSchema, formData);
    const user = await registerUser({ ...data, locale: await getRequestLang() });
    await createSession(user, meta);
    await audit({ actorId: String(user._id), action: "auth.signup", summary: `New ${user.role} account @${user.username}`, ip: meta.ip });
    if (user.role === "organizer") next = "/organizer?welcome=1";
  } catch (err) {
    return toActionError(err);
  }
  redirect(next);
}

export async function loginAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  let next: string;
  try {
    const meta = await getRequestMeta();
    const data = parseForm(loginSchema, formData);
    await enforceRateLimit(`login:ip:${meta.ip}`, ...RATE_LIMITS.loginPerIp);
    await enforceRateLimit(`login:email:${data.email}`, ...RATE_LIMITS.loginPerEmail, "Too many sign-in attempts for this account. Please wait 15 minutes or reset your password.");
    const user = await authenticate(data.email, data.password);
    await createSession(user, meta, { remember: data.remember });
    if (user.role === "admin") {
      await audit({ actorId: String(user._id), action: "auth.admin_login", summary: `Admin @${user.username} signed in`, ip: meta.ip });
    }
    next = safeNext(formData.get("next"), user.role === "admin" ? "/admin" : user.role === "organizer" ? "/organizer" : "/dashboard");
  } catch (err) {
    return toActionError(err);
  }
  redirect(next);
}

export async function logoutAction() {
  await destroyCurrentSession();
  redirect("/");
}

export async function signOutEverywhereAction(): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Please sign in again." };
    await destroyAllSessions(user.id, { exceptCurrent: true });
    return { ok: true, message: "Signed out of all other devices." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function forgotPasswordAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const meta = await getRequestMeta();
    const { email } = parseForm(forgotSchema, formData);
    await enforceRateLimit(`forgot:ip:${meta.ip}`, ...RATE_LIMITS.passwordResetPerIp);
    const perEmail = await hitRateLimit(`forgot:email:${email}`, ...RATE_LIMITS.passwordResetPerEmail);
    if (perEmail.ok) await requestPasswordReset(email);
    return { ok: true, message: "If an account exists for that email, we sent a link to reset the password. Check your inbox and spam folder." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function resetPasswordAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const meta = await getRequestMeta();
    await enforceRateLimit(`reset:ip:${meta.ip}`, ...RATE_LIMITS.passwordResetPerIp);
    const data = parseForm(resetSchema, formData);
    const user = await resetPasswordWithToken(data.token, data.password);
    await destroyAllSessions(user._id);
  } catch (err) {
    return toActionError(err);
  }
  redirect("/login?reset=1");
}

export async function resendVerificationAction(): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Please sign in again." };
    if (user.emailVerified) return { ok: true, message: "Your email is already confirmed." };
    await enforceRateLimit(`verify:user:${user.id}`, ...RATE_LIMITS.verifyResendPerUser);
    await connectDB();
    const doc = await User.findById(user.id).select("email name emailVerifiedAt").lean();
    if (doc) await sendVerificationEmail(doc);
    return { ok: true, message: `We sent a new confirmation link to ${user.email}.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function appealAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const meta = await getRequestMeta();
    await enforceRateLimit(`appeal:ip:${meta.ip}`, ...RATE_LIMITS.appealPerIp);
    const data = parseForm(appealSchema, formData);
    await submitAppeal(data.email, data.message);
    return {
      ok: true,
      message: "Thanks. If that email belongs to a suspended or banned account, your appeal is now with our moderators. We will reply by email.",
    };
  } catch (err) {
    return toActionError(err);
  }
}
