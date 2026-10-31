/**
 * Tiny gettext-style translator. English text is the key; `bn.ts` maps it to Bangla.
 * Entries may contain {placeholders}. When a message arrives fully formatted
 * (for example a server error "Try again in 5 minutes."), it is matched against
 * the placeholder templates, so dynamic messages translate too.
 */
import { bn } from "./bn";
import type { Lang } from "./config";

export type Vars = Record<string, string | number>;

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export function toBnDigits(s: string): string {
  return s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

function interpolate(template: string, vars: Vars | undefined, lang: Lang): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => {
    if (!(k in vars)) return m;
    const v = vars[k];
    const str = String(v);
    return lang === "bn" && (typeof v === "number" || /^\d+$/.test(str)) ? toBnDigits(str) : str;
  });
}

type Pattern = { re: RegExp; names: string[]; value: string };
let patterns: Pattern[] | null = null;
function getPatterns(): Pattern[] {
  if (patterns) return patterns;
  patterns = [];
  for (const [key, value] of Object.entries(bn)) {
    if (!key.includes("{")) continue;
    // Skip templates with too little fixed text (like "in {x}"); they would match unrelated strings.
    if (key.replace(/\{\w+\}/g, "").replace(/[^A-Za-z]/g, "").length < 5) continue;
    const names: string[] = [];
    const src = key
      .split(/(\{\w+\})/)
      .map((part) => {
        const m = /^\{(\w+)\}$/.exec(part);
        if (m) {
          names.push(m[1]);
          return "([\\s\\S]+?)";
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("");
    patterns.push({ re: new RegExp(`^${src}$`), names, value });
  }
  return patterns;
}

export function translate(lang: Lang, text: string, vars?: Vars): string {
  if (lang === "en" || !text) return interpolate(text, vars, lang);
  const direct = bn[text] ?? bn[text.replace(/\s+/g, " ").trim()];
  if (direct !== undefined) return interpolate(direct, vars, lang);
  if (!vars) {
    for (const p of getPatterns()) {
      const m = p.re.exec(text);
      if (m) {
        const found: Vars = {};
        p.names.forEach((n, i) => (found[n] = m[i + 1]));
        return interpolate(p.value, found, lang);
      }
    }
  }
  return interpolate(text, vars, lang);
}

export type TFunction = (text: string, vars?: Vars) => string;
export const makeT = (lang: Lang): TFunction => (text, vars) => translate(lang, text, vars);

/** Marks a string for translation without translating it yet (for constant arrays). Identity at runtime. */
export const msg = <T extends string>(text: T): T => text;
