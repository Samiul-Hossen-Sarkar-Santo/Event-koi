import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic route protection: if there is no session cookie at all, send the
 * visitor to the login page before rendering. Real authorization always happens
 * on the server (pages, server actions and route handlers re-check the session).
 */
const PROTECTED = ["/dashboard", "/organizer", "/admin"];
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-ek_session" : "ek_session";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!request.cookies.get(COOKIE)?.value) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/organizer/:path*", "/admin/:path*"],
};
