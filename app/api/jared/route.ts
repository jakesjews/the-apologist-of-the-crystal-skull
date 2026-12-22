import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type ModelMessage,
  type SystemModelMessage,
  type UIMessage,
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { assertAnthropicKey, jaredModel } from "@/lib/anthropic";
import { profile } from "@/lib/difficulty";
import { CustomMoviePayloadSchema, resolveMovie } from "@/lib/movies";
import { buildJaredSystem } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  messages: z.array(z.any()).min(1),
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
  const modelMessages = await convertToModelMessages(
    parsed.data.messages as UIMessage[],
  );

  // Two Anthropic cache breakpoints: the system prompt (stable for the whole
  // session) and the tail of the conversation (so each successive turn reuses
  // the prior turn's cached prefix).
  const instructions: SystemModelMessage = {
    role: "system",
    content: buildJaredSystem(movie, diff),
    providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
  };
  const cached: ModelMessage[] = [...modelMessages];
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
    instructions,
    messages: cached,
    maxOutputTokens: 2500,
    telemetry: { functionId: "jared-reply" },
    providerOptions: {
      anthropic: {
        effort: "low",
        // Winning an exchange raises the level, which rewrites the system
        // prompt mid-conversation. Thinking blocks are bound to the prompt they
        // were created under, so drop stale ones instead of getting a 400.
        thinking: {
          type: "adaptive",
          blockBinding: { prefixMismatchBehavior: "drop_block" },
        },
      },
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
