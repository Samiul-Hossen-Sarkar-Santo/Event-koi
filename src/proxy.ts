import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LANG, isLang, LANG_COOKIE, type Lang } from "@/i18n/config";

/**
 * Runs before every page request.
 *
 * 1. Language: URLs carry no language prefix ("/events" serves English or Bangla).
 *    The language comes from the `ek_lang` cookie (or the browser's Accept-Language
 *    on a first visit) and the request is rewritten internally to /en/... or /bn/....
 *    Links like /bn/events or /events?lang=bn switch the language and are shareable.
 * 2. Optimistic route protection: with no session cookie at all, dashboards
 *    redirect to the login page. Real authorization still happens on the server.
 */
const PROTECTED = ["/dashboard", "/organizer", "/admin"];
const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-ek_session" : "ek_session";
const ONE_YEAR = 60 * 60 * 24 * 365;

function setLangCookie(res: NextResponse, lang: Lang) {
  res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  return res;
}

function detectLang(request: NextRequest): Lang {
  const cookie = request.cookies.get(LANG_COOKIE)?.value;
  if (isLang(cookie)) return cookie;
  const accept = request.headers.get("accept-language") || "";
  return /^\s*bn\b/i.test(accept) ? "bn" : DEFAULT_LANG;
}

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const { pathname, searchParams } = request.nextUrl;

  // /bn/events → set language, then show /events
  const first = pathname.split("/")[1];
  if (isLang(first)) {
    url.pathname = pathname.slice(first.length + 1) || "/";
    return setLangCookie(NextResponse.redirect(url), first);
  }
  // /events?lang=bn → same, for shareable links
  const queryLang = searchParams.get("lang");
  if (isLang(queryLang)) {
    url.searchParams.delete("lang");
    return setLangCookie(NextResponse.redirect(url), queryLang);
  }

  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && !request.cookies.get(SESSION_COOKIE)?.value) {
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  const lang = detectLang(request);
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  const res = NextResponse.rewrite(url);
  if (!request.cookies.get(LANG_COOKIE)) setLangCookie(res, lang);
  return res;
}

export const config = {
  // Everything except API routes, Next.js internals, redirects, media and static files.
  matcher: ["/((?!api/|_next/|go/|media/|images/|icon\\.svg|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|favicon\\.ico).*)"],
};
