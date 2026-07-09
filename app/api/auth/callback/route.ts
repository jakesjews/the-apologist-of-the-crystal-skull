import { NextResponse } from "next/server";

import {
  SESSION_MAX_AGE_SECONDS,
  SESSION_COOKIE,
  signSessionToken,
  verifyToken,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { requestOrigin } from "@/lib/origin";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const origin = await requestOrigin();
  const token = new URL(req.url).searchParams.get("token");
  const failure = NextResponse.redirect(`${origin}/login?error=expired`);

  if (!token) return failure;

  const payload = await verifyToken(token, "login");
  if (!payload) return failure;

  // Approval can be revoked between the email going out and the click.
  const { rows } = await db().query(
    `SELECT 1 FROM signups WHERE email = $1 AND status = 'approved'`,
    [payload.email],
  );
  if (rows.length === 0) return failure;

  const session = await signSessionToken(payload.email);
  const res = NextResponse.redirect(`${origin}/`);
  res.cookies.set(SESSION_COOKIE, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });
  return res;
}
