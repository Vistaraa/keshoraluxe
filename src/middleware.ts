import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { SESSION_COOKIE, verifySession } from "./lib/admin/session";

const intl = createMiddleware(routing);
const LOCALE_ADMIN_RE = new RegExp(`^/(?:${routing.locales.join("|")})(/admin(?:/.*)?)$`);

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Redirect accidental locale-prefixed admin URLs (e.g. /en/admin -> /admin) instead of 404.
  const localeAdmin = pathname.match(LOCALE_ADMIN_RE);
  if (localeAdmin) {
    const url = req.nextUrl.clone();
    url.pathname = localeAdmin[1];
    return NextResponse.redirect(url);
  }

  // Admin panel: English only, and every page except login needs a valid session.
  // (Pages and actions re-check the user against the database too.)
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") return NextResponse.next();
    const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      const url = new URL("/admin/login", req.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return intl(req);
}

export const config = {
  // Skip API routes, Next internals and static files.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
