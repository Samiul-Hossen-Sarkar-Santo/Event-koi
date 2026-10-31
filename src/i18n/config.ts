/** Language settings. Safe for client and server. */
export const LOCALES = ["en", "bn"] as const;
export type Lang = (typeof LOCALES)[number];
export const DEFAULT_LANG: Lang = "en";
/** Remembers the visitor's language. Read by the proxy, Server Actions and route handlers. */
export const LANG_COOKIE = "ek_lang";
export const LANG_NAMES: Record<Lang, string> = { en: "English", bn: "বাংলা" };

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "bn";
}
