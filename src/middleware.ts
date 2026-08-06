import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/**
 * Gates the whole app. Everything except the login route and static assets
 * requires a valid session cookie; the check is signature-only so it runs on
 * the edge without touching the database.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const session = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
  );

  // First-run setup guards itself by checking the database (middleware runs on
  // the edge and cannot query Postgres), so it is simply let through here.
  if (pathname === "/setup") return NextResponse.next();

  if (pathname === "/login") {
    // Already signed in — no reason to show the login form again.
    if (session) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    // Send them back where they were headed once they sign in.
    if (pathname !== "/") loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Everything except Next internals, the icon, and other static files.
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)",
  ],
};
