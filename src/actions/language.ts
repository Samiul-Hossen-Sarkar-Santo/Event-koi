"use server";

import { cookies } from "next/headers";
import { isLang, LANG_COOKIE, type Lang } from "@/i18n/config";
import { getCurrentUser } from "@/server/auth/session";
import { connectDB } from "@/server/db";
import { User } from "@/server/models/user";

/** Remember the chosen language (cookie, and on the account so emails match). */
export async function setLanguageAction(lang: Lang) {
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const user = await getCurrentUser();
  if (user) {
    await connectDB();
    await User.updateOne({ _id: user.id }, { $set: { locale: lang } });
  }
}
