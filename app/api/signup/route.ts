import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { requestOrigin } from "@/lib/origin";
import { verifyTurnstile } from "@/lib/turnstile";

export const runtime = "nodejs";

const RequestSchema = z.object({
  name: z.string().trim().min(1).max(120),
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

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();
  let isNew = false;
  try {
    const { rowCount } = await db().query(
      `INSERT INTO signups (name, email) VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING`,
      [name, email],
    );
    isNew = (rowCount ?? 0) > 0;
  } catch (error) {
    console.error("signup insert failed", error);
    return NextResponse.json(
      { error: "Could not save your application" },
      { status: 500 },
    );
  }

  if (isNew) {
    const notify = process.env.NOTIFY_EMAIL;
    if (notify) {
      await sendEmail({
        to: notify,
        subject: `New petition: ${name}`,
        text: [
          `${name} <${email}> has petitioned for entry to The Apologist.`,
          "",
          `Review it at ${await requestOrigin()}/admin`,
        ].join("\n"),
      });
    }
  }

  return NextResponse.json({ ok: true });
}
