import { NextResponse } from "next/server";
import { z } from "zod";

import { ADVOCATE_VOICE_SETTINGS, synthesizeSpeech } from "@/lib/speech";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  text: z.string().trim().min(1).max(5_000),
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

  return synthesizeSpeech({
    text: parsed.data.text,
    voiceId: process.env.ELEVENLABS_ADVOCATE_VOICE_ID,
    voiceSettings: ADVOCATE_VOICE_SETTINGS,
  });
}
