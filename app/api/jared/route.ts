import {
  convertToModelMessages,
  streamText,
  type ModelMessage,
  type UIMessage,
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { assertAnthropicKey, jaredModel } from "@/lib/anthropic";
import { profile } from "@/lib/difficulty";
import { getMovie } from "@/lib/movies";
import { buildJaredSystem } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  messages: z.array(z.any()).min(1),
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
  const modelMessages = await convertToModelMessages(
    parsed.data.messages as UIMessage[],
  );

  // Two Anthropic cache breakpoints: the system prompt (stable for the whole
  // session) and the tail of the conversation (so each successive turn reuses
  // the prior turn's cached prefix).
  const cached: ModelMessage[] = [
    {
      role: "system",
      content: buildJaredSystem(movie, diff, parsed.data.unhinged),
      providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
    },
    ...modelMessages,
  ];
  const tail = cached[cached.length - 1];
  if (tail && tail.role !== "system") {
    cached[cached.length - 1] = {
      ...tail,
      providerOptions: {
        ...tail.providerOptions,
        anthropic: { cacheControl: { type: "ephemeral" } },
      },
    };
  }

  const result = streamText({
    model: jaredModel(),
    messages: cached,
    temperature: Math.min(
      1,
      0.7 + diff.jaredIntensity * 0.2 + (parsed.data.unhinged ? 0.1 : 0),
    ),
    maxOutputTokens: 260,
  });

  return result.toUIMessageStreamResponse();
}
