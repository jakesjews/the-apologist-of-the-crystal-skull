import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE, verifyToken } from "@/lib/auth";

const REALM = 'Basic realm="The Apologist", charset="UTF-8"';

// Reachable without any credentials so strangers can petition and members
// can request sign-in links.
const PUBLIC_PATHS = [
  "/signup",
  "/api/signup",
  "/login",
  "/api/login",
  "/api/auth/callback",
];

export async function proxy(req: NextRequest) {
  if (process.env.NODE_ENV !== "production") {
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;

  if (PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.next();
  }

  // The admissions desk stays behind the editor's password.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return requireBasicAuth(req);
  }

  // Everything else requires an approved-member session.
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (cookie && (await verifyToken(cookie, "session"))) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

function requireBasicAuth(req: NextRequest) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) {
    return new NextResponse("Server is not configured.", { status: 500 });
  }

  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Basic ")) {
    try {
      const decoded = atob(auth.slice(6));
      const colon = decoded.indexOf(":");
      const provided = colon >= 0 ? decoded.slice(colon + 1) : decoded;
      if (safeEqual(provided, expected)) {
        return NextResponse.next();
      }
    } catch {
      // fall through to 401
    }
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "www-authenticate": REALM },
  });
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
