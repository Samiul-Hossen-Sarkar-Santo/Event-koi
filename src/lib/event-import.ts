/**
 * Pure helpers that turn messy event text (a pasted Facebook post, a web page's
 * metadata) into a draft for the event form. No network access here, so it is
 * easy to test. Every value is a suggestion: the organizer reviews and edits it.
 */

export type ImportedEvent = {
  title?: string;
  summary?: string;
  description?: string;
  startAt?: string; // ISO
  endAt?: string; // ISO
  registrationDeadline?: string; // ISO
  mode?: "in_person" | "online" | "hybrid";
  venue?: string;
  city?: string;
  registrationUrl?: string;
  fee?: string;
  eligibility?: string;
  teamSize?: string;
  prizes?: string;
  category?: string; // category slug
  facebookUrl?: string;
  imageUrl?: string;
};

const TZ_OFFSET_HOURS = 6; // Asia/Dhaka, no daylight saving

const BN_DIGITS: Record<string, string> = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };

const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5,
  jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
  জানুয়ারি: 0, জানুয়ারী: 0, ফেব্রুয়ারি: 1, ফেব্রুয়ারী: 1, মার্চ: 2, এপ্রিল: 3, মে: 4, জুন: 5, জুলাই: 6, আগস্ট: 7, অগাস্ট: 7,
  সেপ্টেম্বর: 8, অক্টোবর: 9, নভেম্বর: 10, ডিসেম্বর: 11,
};
const MONTH_RE = Object.keys(MONTHS)
  .sort((a, b) => b.length - a.length)
  .join("|");

export const BD_CITIES = [
  "Dhaka", "Chattogram", "Chittagong", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Barisal", "Rangpur", "Mymensingh",
  "Cumilla", "Comilla", "Gazipur", "Narayanganj", "Savar", "Bogura", "Bogra", "Jessore", "Jashore", "Cox's Bazar", "Noakhali", "Dinajpur",
];

const CATEGORY_KEYWORDS: [slug: string, re: RegExp][] = [
  ["hackathon", /hackathon|hack\s?fest|codeathon|ideathon|হ্যাকাথন/i],
  ["programming-contest", /programming contest|coding contest|\bcpc\b|\bicpc\b|\bncpc\b|\biupc\b|competitive programming|code\s?war|প্রোগ্রামিং/i],
  ["olympiad", /olympiad|অলিম্পিয়াড/i],
  ["business-competition", /business competition|case competition|bizcomp|biz comp|pitch (competition|battle|deck)|startup competition|business case/i],
  ["quiz", /\bquiz|কুইজ/i],
  ["science-fair", /science fair|science fest|project (show|showcase|exhibition)|innovation fair|বিজ্ঞান মেলা/i],
  ["debate", /debate|\bmun\b|model united nations|বিতর্ক/i],
  ["robotics", /robot|drone|line follower|রোবট/i],
  ["esports", /esports?|e-sports|gaming tournament|valorant|pubg|free fire|fifa|dota/i],
  ["career", /job fair|career fair|recruitment|career fest/i],
  ["workshop", /workshop|bootcamp|hands-on|কর্মশালা/i],
  ["seminar", /seminar|webinar|talk show|panel discussion|conference|summit|সেমিনার/i],
  ["art-photography", /photography|photo contest|art (contest|exhibition|competition)|painting/i],
  ["cultural", /cultural|concert|music fest|drama|dance|সাংস্কৃতিক/i],
  ["sports", /tournament|football|cricket|badminton|sports day|athletic/i],
];

export function normalizeText(input: string): string {
  return input
    .replace(/[০-৯]/g, (d) => BN_DIGITS[d] ?? d)
    .replace(/\r\n?/g, "\n")
    .replace(/[​-‍﻿]/g, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function clean(s: string | undefined, max: number): string | undefined {
  if (!s) return undefined;
  const v = s.replace(/\s+/g, " ").trim();
  if (!v) return undefined;
  return v.length > max ? v.slice(0, max - 1).trimEnd() + "…" : v;
}

/** A Date for a wall-clock time in Bangladesh. */
function dhaka(y: number, m: number, d: number, h = 0, min = 0): Date {
  return new Date(Date.UTC(y, m, d, h - TZ_OFFSET_HOURS, min));
}

function parseTime(raw: string | undefined): { h: number; m: number } | null {
  if (!raw) return null;
  const t = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i.exec(raw);
  if (!t) return null;
  let h = Number(t[1]);
  const m = t[2] ? Number(t[2]) : 0;
  const ap = t[3]?.toLowerCase().replace(/\./g, "");
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  if (h > 23 || m > 59) return null;
  return { h, m };
}

type FoundDate = { start: Date; end?: Date; index: number; hasTime: boolean };

/** Year for a date written without one: the next time that day comes round. */
function guessYear(m: number, d: number, now: Date): number {
  const y = now.getUTCFullYear();
  const candidate = dhaka(y, m, d);
  return candidate.getTime() < now.getTime() - 30 * 86400_000 ? y + 1 : y;
}

const TIME = String.raw`(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)|\d{1,2}[:.]\d{2})`;

/** Finds the first date (with optional time and range) in a line of text. */
export function findDate(line: string, now: Date = new Date()): FoundDate | null {
  const text = normalizeText(line);
  // ISO 2026-11-15 or 2026-11-15T10:00
  const m = /(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(text);
  if (m) {
    const start = dhaka(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
    return { start, index: m.index, hasTime: Boolean(m[4]) };
  }
  const patterns: { re: RegExp; get: (x: RegExpExecArray) => { y?: number; mo: number; d: number; d2?: number } }[] = [
    // November 15, 2026 / Nov 15-16, 2026 / Nov 15
    {
      re: new RegExp(String.raw`(?<![\p{L}])(${MONTH_RE})\.?\s+(\d{1,2})(?!\d)(?:st|nd|rd|th)?(?:\s*[-–—]\s*(\d{1,2})(?!\d)(?:st|nd|rd|th)?)?(?:,?\s+(\d{4}))?`, "iu"),
      get: (x) => ({ mo: MONTHS[x[1].toLowerCase()], d: +x[2], d2: x[3] ? +x[3] : undefined, y: x[4] ? +x[4] : undefined }),
    },
    // 15 November 2026 / 15-16 Nov / ১৫ নভেম্বর ২০২৬
    {
      re: new RegExp(String.raw`(?<!\d)(\d{1,2})(?:st|nd|rd|th)?(?:\s*[-–—]\s*(\d{1,2})(?:st|nd|rd|th)?)?\s+(?:of\s+)?(${MONTH_RE})(?![\p{L}])\.?,?(?:\s+(\d{4}))?`, "iu"),
      get: (x) => ({ mo: MONTHS[x[3].toLowerCase()], d: +x[1], d2: x[2] ? +x[2] : undefined, y: x[4] ? +x[4] : undefined }),
    },
    // 15/11/2026 or 15.11.2026 (day first, as written in Bangladesh)
    {
      re: /\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/,
      get: (x) => ({ d: +x[1], mo: +x[2] - 1, y: +x[3] }),
    },
  ];
  // Use the match that appears first in the line, whichever pattern found it.
  const matches = patterns
    .map((p) => ({ p, m: p.re.exec(text) }))
    .filter((x): x is { p: (typeof patterns)[number]; m: RegExpExecArray } => x.m !== null)
    .sort((a, b) => a.m.index - b.m.index);
  for (const { p, m } of matches) {
    const v = p.get(m);
    if (v.mo === undefined || v.mo < 0 || v.mo > 11 || v.d < 1 || v.d > 31) continue;
    const y = v.y ?? guessYear(v.mo, v.d, now);
    const after = text.slice(m.index + m[0].length);
    const times = [...after.matchAll(new RegExp(TIME, "gi"))].slice(0, 2).map((t) => parseTime(t[1]));
    const t1 = times[0];
    const start = dhaka(y, v.mo, v.d, t1?.h ?? 0, t1?.m ?? 0);
    let end: Date | undefined;
    // A second date later in the line ("Nov 15 at 10 AM – Nov 16 at 5 PM").
    const rest = after.replace(new RegExp(TIME, "i"), "");
    const second = rest && new RegExp(String.raw`(?:[-–—]|to|until)\s*(?:\w+,\s*)?(${MONTH_RE})\.?\s+(\d{1,2})`, "i").exec(rest);
    if (second) {
      const mo2 = MONTHS[second[1].toLowerCase()];
      const tEnd = parseTime(new RegExp(TIME, "i").exec(rest.slice(second.index + second[0].length))?.[1]);
      end = dhaka(mo2 < v.mo ? y + 1 : y, mo2, +second[2], tEnd?.h ?? 23, tEnd?.m ?? (tEnd ? 0 : 59));
    } else if (v.d2 && v.d2 > v.d) {
      const t2 = times[1];
      end = dhaka(y, v.mo, v.d2, t2?.h ?? 23, t2?.m ?? (t2 ? 0 : 59));
    } else if (times[1]) {
      end = dhaka(y, v.mo, v.d, times[1].h, times[1].m);
      if (end <= start) end = undefined;
    }
    return { start, end, index: m.index, hasTime: Boolean(t1) };
  }
  return null;
}

const URL_RE = /https?:\/\/[^\s<>"')\]]+/gi;
const REG_HOSTS = /forms\.gle|docs\.google\.com\/forms|forms\.office\.com|typeform\.com|jotform|tally\.so|eventbrite|bit\.ly|tinyurl|rb\.gy|linktr\.ee|devfolio|hackerearth|toph\.co|codeforces|vjudge|airtable\.com|ticket/i;

function lineAfterLabel(lines: string[], re: RegExp): string | undefined {
  for (const l of lines) {
    const m = re.exec(l);
    if (m) {
      let rest = l.slice(m.index + m[0].length);
      for (let i = 0; i < 3; i++) rest = rest.replace(/^\s*[:：\-–—]\s*/, "").replace(/^\s*(venue|location|place|address|ভেন্যু|স্থান)\s*[:：\-–—]\s*/i, "");
      rest = rest.trim();
      if (rest) return rest;
    }
  }
  return undefined;
}

export function guessCategory(text: string): string | undefined {
  for (const [slug, re] of CATEGORY_KEYWORDS) if (re.test(text)) return slug;
  return undefined;
}

export function guessCity(text: string): string | undefined {
  for (const c of BD_CITIES) if (new RegExp(`\\b${c.replace(/'/g, "'?")}\\b`, "i").test(text)) return c === "Chittagong" ? "Chattogram" : c === "Barisal" ? "Barishal" : c === "Comilla" ? "Cumilla" : c === "Bogra" ? "Bogura" : c === "Jessore" ? "Jashore" : c;
  return undefined;
}

function summaryFrom(description: string): string | undefined {
  const firstPara = description.split(/\n{2,}|\n/).map((p) => p.trim()).find((p) => p.length > 30) ?? description;
  const sentences = firstPara.match(/[^.!?।]+[.!?।]+/g) ?? [firstPara];
  let out = "";
  for (const s of sentences) {
    if ((out + s).length > 220) break;
    out += s;
  }
  return clean(out || firstPara, 240);
}

/** Parse free text such as a copied Facebook event or post. */
export function parseEventText(raw: string, now: Date = new Date()): ImportedEvent {
  const text = normalizeText(raw).slice(0, 20000);
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const out: ImportedEvent = {};

  const deadlineRe = /deadline|last date|register by|registration (closes|ends|deadline)|apply by|শেষ তারিখ|নিবন্ধনের শেষ/i;
  for (const l of lines) {
    if (out.registrationDeadline || !deadlineRe.test(l)) continue;
    const d = findDate(l, now);
    if (d) {
      let deadline = d.end ?? d.start;
      // Deadlines written without a time mean "by the end of that day".
      if (!d.end && !d.hasTime) deadline = new Date(deadline.getTime() + (23 * 60 + 59) * 60_000);
      out.registrationDeadline = deadline.toISOString();
    }
  }
  for (const l of lines) {
    if (deadlineRe.test(l)) continue;
    const d = findDate(l, now);
    if (d) {
      out.startAt = d.start.toISOString();
      if (d.end) out.endAt = d.end.toISOString();
      break;
    }
  }

  const title = lines.find((l) => l.length >= 4 && l.length <= 140 && !findDate(l, now) && !/^https?:/i.test(l) && /[A-Za-zঀ-৿]/.test(l));
  out.title = clean(title?.replace(/^[^\p{L}\p{N}]+/u, ""), 140);

  const urls = [...text.matchAll(URL_RE)].map((m) => m[0].replace(/[.,;:!?]+$/, ""));
  out.registrationUrl = urls.find((u) => REG_HOSTS.test(u)) ?? urls.find((u) => !/facebook\.com|fb\.me|fb\.com/i.test(u));
  out.facebookUrl = urls.find((u) => /facebook\.com\/(?!events)/i.test(u));

  const venue = lineAfterLabel(lines, /\b(venue|location|place|address)\b|📍|ভেন্যু|স্থান/i);
  const online = /\bonline\b|zoom|google meet|\bmeet\.google|microsoft teams|virtual|অনলাইন/i.test(text);
  if (venue && !/^online$/i.test(venue)) {
    out.venue = clean(venue, 200);
    out.mode = online ? "hybrid" : "in_person";
  } else if (online) {
    out.mode = "online";
  }
  out.city = guessCity(venue ?? text);

  const fee = lineAfterLabel(lines, /registration fee|entry fee|\bfee\b|ফি/i);
  if (fee) out.fee = clean(fee, 60);
  else if (/\bfree (registration|entry|of charge)\b|\bno (registration )?fee\b|ফ্রি/i.test(text)) out.fee = "Free";
  const eligibility = lineAfterLabel(lines, /eligibility|who can (join|participate|apply)|open (to|for)|যোগ্যতা/i);
  if (eligibility) out.eligibility = clean(eligibility, 300);
  const team = lineAfterLabel(lines, /team size|team of|members per team|সদস্য/i);
  if (team) out.teamSize = clean(team, 60);
  const prizeLines = lines.filter((l) => /prize|award|reward|cash|পুরস্কার/i.test(l)).slice(0, 8);
  if (prizeLines.length) out.prizes = prizeLines.join("\n").slice(0, 5000);

  const description = text.slice(0, 10000);
  out.description = description;
  const prose = lines.filter((l) => l !== title && l.length > 40 && !findDate(l, now) && !/^[^:：]{1,30}[:：]/.test(l) && !/^https?:/i.test(l));
  out.summary = summaryFrom(prose.join("\n") || lines.filter((l) => l !== title).join("\n"));
  out.category = guessCategory(text);
  return out;
}

/* --------------------------- Web page metadata --------------------------- */

function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function meta(html: string, key: string): string | undefined {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "i");
  const tag = re.exec(html)?.[0];
  const content = tag && /content=["']([^"']*)["']/i.exec(tag)?.[1];
  return content ? decodeEntities(content).trim() : undefined;
}

type JsonLdPlace = { name?: string; address?: string | { streetAddress?: string; addressLocality?: string }; "@type"?: string };

type JsonLdEvent = {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  image?: string | string[] | { url?: string };
  url?: string;
  eventAttendanceMode?: string;
  location?: JsonLdPlace | JsonLdPlace[];
  offers?: { url?: string; price?: string | number; priceCurrency?: string } | { url?: string; price?: string | number; priceCurrency?: string }[];
};

function findJsonLdEvent(html: string): JsonLdEvent | null {
  const scripts = html.match(/<script[^>]+application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) ?? [];
  for (const s of scripts) {
    const body = s.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      const data: unknown = JSON.parse(body);
      const stack: unknown[] = [data];
      while (stack.length) {
        const node = stack.pop();
        if (Array.isArray(node)) stack.push(...node);
        else if (node && typeof node === "object") {
          const obj = node as Record<string, unknown>;
          const type = obj["@type"];
          if ((typeof type === "string" && /Event$/.test(type)) || (Array.isArray(type) && type.some((t) => typeof t === "string" && /Event$/.test(t)))) return obj as JsonLdEvent;
          if (obj["@graph"]) stack.push(obj["@graph"]);
        }
      }
    } catch {
      /* invalid JSON-LD: ignore */
    }
  }
  return null;
}

/** Event details from a web page (JSON-LD Event, then Open Graph tags, then visible text). */
export function parseEventHtml(html: string, pageUrl: string, now: Date = new Date()): ImportedEvent {
  const ld = findJsonLdEvent(html);
  const ogTitle = meta(html, "og:title") ?? decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? "").trim();
  const ogDesc = meta(html, "og:description") ?? meta(html, "description");
  const ogImage = meta(html, "og:image");
  const textOut = parseEventText([ld?.name ?? ogTitle, ld?.description ?? ogDesc ?? ""].filter(Boolean).join("\n\n"), now);
  const out: ImportedEvent = { ...textOut };
  if (ld?.name || ogTitle) out.title = clean(ld?.name ?? ogTitle, 140);
  const desc = ld?.description ?? ogDesc;
  if (desc) {
    out.description = decodeEntities(desc).slice(0, 10000);
    out.summary = summaryFrom(out.description);
  }
  const toIso = (v?: string) => {
    if (!v) return undefined;
    const hasZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(v);
    const d = new Date(hasZone || !/T/.test(v) ? v : `${v}+06:00`);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  };
  if (ld?.startDate) out.startAt = toIso(ld.startDate) ?? out.startAt;
  if (ld?.endDate) out.endAt = toIso(ld.endDate) ?? out.endAt;
  const loc = Array.isArray(ld?.location) ? ld?.location[0] : ld?.location;
  if (loc?.name || loc?.address) {
    const addr = typeof loc.address === "string" ? loc.address : [loc.address?.streetAddress, loc.address?.addressLocality].filter(Boolean).join(", ");
    out.venue = clean([loc.name, addr].filter(Boolean).join(", "), 200);
    out.city = guessCity(addr || loc.name || "") ?? out.city;
  }
  if (ld?.eventAttendanceMode) {
    if (/Online/i.test(ld.eventAttendanceMode)) out.mode = "online";
    else if (/Mixed/i.test(ld.eventAttendanceMode)) out.mode = "hybrid";
    else out.mode = "in_person";
  }
  const offer = Array.isArray(ld?.offers) ? ld?.offers[0] : ld?.offers;
  if (offer?.url) out.registrationUrl = offer.url;
  if (offer?.price !== undefined) out.fee = Number(offer.price) === 0 ? "Free" : clean(`${offer.priceCurrency ?? "BDT"} ${offer.price}`, 60);
  const img = ld?.image ? (typeof ld.image === "string" ? ld.image : Array.isArray(ld.image) ? ld.image[0] : ld.image.url) : ogImage;
  if (img) {
    try {
      out.imageUrl = new URL(img, pageUrl).toString();
    } catch {
      /* ignore bad image URL */
    }
  }
  if (!out.registrationUrl && !/facebook\.com|fb\.me/i.test(pageUrl)) out.registrationUrl = pageUrl;
  out.category = guessCategory(`${out.title ?? ""} ${out.description ?? ""}`) ?? out.category;
  return out;
}

/** Map a Bright Data "Facebook events" record to our draft. Unknown fields are ignored. */
export function fromBrightData(rec: Record<string, unknown>, now: Date = new Date()): ImportedEvent {
  const str = (k: string) => (typeof rec[k] === "string" ? (rec[k] as string) : undefined);
  const name = str("name") ?? str("title") ?? str("event_name");
  const description = str("description") ?? str("event_description") ?? "";
  const base = parseEventText([name, description].filter(Boolean).join("\n\n"), now);
  const iso = (v?: string) => {
    if (!v) return undefined;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  };
  const location = str("location") ?? str("location_name");
  const address = str("address") ?? str("location_address");
  const out: ImportedEvent = {
    ...base,
    title: clean(name, 140) ?? base.title,
    description: description ? description.slice(0, 10000) : base.description,
    summary: description ? summaryFrom(description) : base.summary,
    startAt: iso(str("start_date") ?? str("start_time") ?? str("date")) ?? base.startAt,
    endAt: iso(str("end_date") ?? str("end_time")) ?? base.endAt,
    imageUrl: str("cover_photo") ?? str("cover_image") ?? str("image") ?? undefined,
    facebookUrl: str("organizer_url") ?? base.facebookUrl,
  };
  if (location || address) {
    out.venue = clean([location, address].filter(Boolean).join(", "), 200);
    out.city = guessCity(`${address ?? ""} ${location ?? ""}`) ?? out.city;
  }
  if (rec.is_online === true) out.mode = out.venue ? "hybrid" : "online";
  else if (out.venue) out.mode = "in_person";
  const ticket = str("ticket_url") ?? str("tickets_url");
  if (ticket) out.registrationUrl = ticket;
  out.category = guessCategory(`${name ?? ""} ${str("category") ?? ""} ${description}`) ?? out.category;
  return out;
}

export function isFacebookUrl(url: string): boolean {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return h === "fb.me" || h === "fb.com" || h.endsWith(".fb.com") || h === "facebook.com" || h.endsWith(".facebook.com");
  } catch {
    return false;
  }
}
