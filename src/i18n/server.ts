import "server-only";
import { cookies } from "next/headers";
import { lang as rootLang } from "next/root-params";
import { DEFAULT_LANG, isLang, LANG_COOKIE, type Lang } from "./config";
import { makeT, type TFunction } from "./translate";

/** Language and translator for Server Components (from the [lang] route segment). */
export async function getT(): Promise<{ lang: Lang; t: TFunction }> {
  const value = await rootLang();
  const lang = isLang(value) ? value : DEFAULT_LANG;
  return { lang, t: makeT(lang) };
}

/** Language for Server Actions and Route Handlers, which cannot read route params. */
export async function getRequestLang(): Promise<Lang> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(value) ? value : DEFAULT_LANG;
}
