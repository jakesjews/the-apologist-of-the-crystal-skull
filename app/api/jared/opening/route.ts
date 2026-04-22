import { streamText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { assertAnthropicKey, jaredModel } from "@/lib/anthropic";
import { profile } from "@/lib/difficulty";
import { getMovie } from "@/lib/movies";
import { buildJaredSystem } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  movieId: z.string(),
  level: z.number().int().positive(),
  unhinged: z.boolean().optional().default(false),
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

  const movie = getMovie(parsed.data.movieId);
  if (!movie) {
    return NextResponse.json({ error: "Unknown movie" }, { status: 404 });
  }

  try {
    assertAnthropicKey();
  } catch {
    return NextResponse.json(
      { error: "Server is not configured." },
      { status: 500 },
    );
  }

  const diff = profile(parsed.data.level);
  const result = streamText({
    model: jaredModel(),
    messages: [
      {
        role: "system",
        content: buildJaredSystem(movie, diff, parsed.data.unhinged),
        providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
      },
      {
        role: "user",
        content:
          "Open the argument. Launch into your ONE opening complaint, no preamble, no greeting. Keep it to 2–4 sentences, one focused point.",
      },
    ],
    temperature: Math.min(
      1,
      0.75 + diff.jaredIntensity * 0.15 + (parsed.data.unhinged ? 0.1 : 0),
    ),
    maxOutputTokens: 240,
  });

  return result.toTextStreamResponse();
}
