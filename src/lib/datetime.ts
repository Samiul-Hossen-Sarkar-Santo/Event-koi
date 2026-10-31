/**
 * Date helpers. All event times are stored as UTC instants and displayed in the
 * site time zone (Asia/Dhaka). Form inputs use `datetime-local` strings, which are
 * interpreted as wall-clock time in the site time zone.
 */
import { siteConfig } from "@/config/site";

const TZ = siteConfig.timeZone;

function partsInZone(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const out: Record<string, number> = {};
  for (const p of fmt.formatToParts(date)) {
    if (p.type !== "literal") out[p.type] = Number(p.value);
  }
  return out as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** Offset in minutes of `timeZone` from UTC at the given instant. */
function zoneOffsetMinutes(date: Date, timeZone: string) {
  const p = partsInZone(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

/**
 * Parse a `YYYY-MM-DDTHH:mm` wall-clock string in the site time zone into a Date.
 * Returns null for invalid input.
 */
export function parseLocalDateTime(value: string | null | undefined, timeZone: string = TZ): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const offset = zoneOffsetMinutes(new Date(guess), timeZone);
  const result = new Date(guess - offset * 60000);
  // Re-check in case the guess crossed an offset change.
  const offset2 = zoneOffsetMinutes(result, timeZone);
  const final = offset2 === offset ? result : new Date(guess - offset2 * 60000);
  const check = partsInZone(final, timeZone);
  if (check.year !== y || check.month !== mo || check.day !== d) return null;
  return final;
}

/** Format a Date as a `datetime-local` input value in the site time zone. */
export function toLocalInputValue(date: Date | string | null | undefined, timeZone: string = TZ): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const p = partsInZone(d, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

export type DateLang = "en" | "bn";

const LOCALE_TAG: Record<DateLang, { date: string; time: string }> = {
  en: { date: "en-GB", time: "en-US" },
  bn: { date: "bn-BD", time: "bn-BD" },
};

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(lang: DateLang, kind: "date" | "short" | "time" | "month"): Intl.DateTimeFormat {
  const key = `${lang}:${kind}`;
  let f = formatters.get(key);
  if (!f) {
    const tags = LOCALE_TAG[lang] ?? LOCALE_TAG.en;
    const opts: Record<typeof kind, Intl.DateTimeFormatOptions> = {
      date: { timeZone: TZ, weekday: "short", day: "numeric", month: "short", year: "numeric" },
      short: { timeZone: TZ, day: "numeric", month: "short" },
      time: { timeZone: TZ, hour: "numeric", minute: "2-digit" },
      month: { timeZone: TZ, month: "short" },
    };
    f = new Intl.DateTimeFormat(kind === "time" ? tags.time : tags.date, opts[kind]);
    formatters.set(key, f);
  }
  return f;
}

/** A valid Date, or null for missing/invalid input (never throws). */
export function toDate(d: Date | string | null | undefined): Date | null {
  if (!d) return null;
  const x = d instanceof Date ? d : new Date(d);
  return Number.isNaN(x.getTime()) ? null : x;
}

export const formatDate = (d: Date | string | null | undefined, lang: DateLang = "en") => {
  const x = toDate(d);
  return x ? formatter(lang, "date").format(x) : "";
};
export const formatShortDate = (d: Date | string | null | undefined, lang: DateLang = "en") => {
  const x = toDate(d);
  return x ? formatter(lang, "short").format(x) : "";
};
export const formatTime = (d: Date | string | null | undefined, lang: DateLang = "en") => {
  const x = toDate(d);
  return x ? formatter(lang, "time").format(x) : "";
};
export const formatDateTime = (d: Date | string | null | undefined, lang: DateLang = "en") => {
  const x = toDate(d);
  return x ? `${formatDate(x, lang)}, ${formatTime(x, lang)}` : "";
};

/** "Sat, 8 Nov 2026 · 10:00 AM" or a range when an end time is given. */
export function formatEventWhen(start: Date | string | null | undefined, end?: Date | string | null, lang: DateLang = "en"): string {
  const s = toDate(start);
  if (!s) return "";
  const e = toDate(end);
  const to = lang === "bn" ? " থেকে " : " to ";
  if (!e) return `${formatDate(s, lang)} \u00b7 ${formatTime(s, lang)}`;
  const sameDay = toLocalInputValue(s).slice(0, 10) === toLocalInputValue(e).slice(0, 10);
  if (sameDay) return `${formatDate(s, lang)} \u00b7 ${formatTime(s, lang)}${to}${formatTime(e, lang)}`;
  return `${formatDate(s, lang)}, ${formatTime(s, lang)}${to}${formatDate(e, lang)}, ${formatTime(e, lang)}`;
}

/** Month abbreviation and day number for date badges. */
export function dateBadge(d: Date | string | null | undefined, lang: DateLang = "en") {
  const x = toDate(d);
  if (!x) return { month: "", day: "" };
  const p = partsInZone(x, TZ);
  const month = formatter(lang, "month").format(x);
  return { month: lang === "en" ? month.toUpperCase() : month, day: formatNumber(p.day, lang) };
}

export function formatNumber(n: number, lang: DateLang = "en"): string {
  return n.toLocaleString(lang === "bn" ? "bn-BD" : "en-US");
}

/** Human relative time like "in 3 days" / "2 hours ago". */
export function relativeTime(d: Date | string | null | undefined, now: Date = new Date(), lang: DateLang = "en"): string {
  const x = toDate(d);
  if (!x) return "";
  const diff = x.getTime() - now.getTime();
  const rtf = new Intl.RelativeTimeFormat(lang === "bn" ? "bn-BD" : "en", { numeric: "auto" });
  const abs = Math.abs(diff);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (abs < hour) return rtf.format(Math.round(diff / minute), "minute");
  if (abs < day) return rtf.format(Math.round(diff / hour), "hour");
  if (abs < 30 * day) return rtf.format(Math.round(diff / day), "day");
  if (abs < 365 * day) return rtf.format(Math.round(diff / (30 * day)), "month");
  return rtf.format(Math.round(diff / (365 * day)), "year");
}

/** Format a Date as an iCalendar UTC timestamp (YYYYMMDDTHHMMSSZ). */
export function toIcsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Short counts like 1.2K (English) or ১.২ হা (Bangla). */
export function formatCompact(n: number, lang: DateLang = "en"): string {
  if (n < 1000) return formatNumber(n, lang);
  return new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/** Calendar day in Bangladesh (UTC+6, no daylight saving) as YYYY-MM-DD. */
export function dhakaDay(d: Date): string {
  return new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10);
}
