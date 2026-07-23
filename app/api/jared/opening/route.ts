import { createTextStreamResponse, streamText, toTextStream } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { assertAnthropicKey, jaredModel } from "@/lib/anthropic";
import { profile } from "@/lib/difficulty";
import { CustomMoviePayloadSchema, resolveMovie } from "@/lib/movies";
import { buildJaredSystem } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  movieId: z.string(),
  level: z.number().int().positive(),
  custom: CustomMoviePayloadSchema.optional(),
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

  const movie = resolveMovie(parsed.data.movieId, parsed.data.custom);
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
    abortSignal: req.signal,
    instructions: {
      role: "system",
      content: buildJaredSystem(movie, diff),
      providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
    },
    messages: [
      {
        role: "user",
        content:
          "Open the argument. Launch into your ONE opening complaint, no preamble, no greeting. Keep it to 2–4 sentences, one focused point.",
      },
    ],
    maxOutputTokens: 2500,
    providerOptions: {
      anthropic: {
        thinking: { type: "adaptive" },
        effort: "medium",
      },
    },
  });

  return createTextStreamResponse({
    stream: toTextStream({ stream: result.stream }),
  });
}
