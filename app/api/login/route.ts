import { NextResponse } from "next/server";
import { z } from "zod";

import { signLoginToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { requestOrigin } from "@/lib/origin";
import { verifyTurnstile } from "@/lib/turnstile";

export const runtime = "nodejs";

const RequestSchema = z.object({
  email: z.email().max(254),
  turnstileToken: z.string().min(1).max(4096),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const captcha = await verifyTurnstile(parsed.data.turnstileToken, ip);
  if (!captcha.ok) {
    const status = captcha.reason === "not-configured" ? 500 : 403;
    return NextResponse.json(
      { error: "Captcha verification failed" },
      { status },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const { rows } = await db().query<{ email: string }>(
    `SELECT email FROM signups WHERE email = $1 AND status = 'approved'`,
    [email],
  );

  // Send only to approved members, but answer identically either way so the
  // form can't be used to probe who is on the list.
  if (rows.length > 0) {
    const token = await signLoginToken(email);
    const link = `${await requestOrigin()}/api/auth/callback?token=${encodeURIComponent(token)}`;
    await sendEmail({
      to: email,
      subject: "Your entrance to The Apologist",
      text: [
        "Your sign-in link is ready. It expires in one hour.",
        "",
        link,
        "",
        "If you did not request this, ignore it and no one gets in.",
      ].join("\n"),
    });
  }

  return NextResponse.json({ ok: true });
}
