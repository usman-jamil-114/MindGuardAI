// File 100 — proxy.ts
// What it does: the first gate in front of the logged-in pages. With no session cookie the visitor is sent to /login.
// This is only a quick redirect, not the real security: every page and action checks role and status on the server.

import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/** No session cookie: go to /login and come back afterwards (?next=). */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/chat/:path*", "/account/:path*", "/counselor/:path*", "/admin/:path*", "/onboarding"],
};
