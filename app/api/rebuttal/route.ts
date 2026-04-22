import {
  convertToModelMessages,
  streamText,
  type ModelMessage,
  type UIMessage,
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { assertAnthropicKey, jaredModel } from "@/lib/anthropic";
import { getMovie } from "@/lib/movies";
import { buildAdvocateSystem } from "@/lib/prompts";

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

  // The model needs to write the next player turn, so flip roles: Jared's
  // attacks become user messages and prior player rebuttals become assistant
  // messages. This leaves Jared's latest message as the final user turn.
  const flipped = (parsed.data.messages as UIMessage[]).map((m) => ({
    ...m,
    role: m.role === "assistant" ? "user" : "assistant",
  })) as UIMessage[];
  const modelMessages = await convertToModelMessages(flipped);

  const cached: ModelMessage[] = [
    {
      role: "system",
      content: buildAdvocateSystem(movie, parsed.data.unhinged),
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
    temperature: parsed.data.unhinged ? 0.8 : 0.6,
    maxOutputTokens: 320,
  });

  return result.toTextStreamResponse();
}
