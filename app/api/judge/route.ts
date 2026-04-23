import { generateText, Output, type UIMessage } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { assertAnthropicKey, judgeModel } from "@/lib/anthropic";
import { profile } from "@/lib/difficulty";
import { CustomMoviePayloadSchema, resolveMovie } from "@/lib/movies";
import { buildJudgeSystem, transcriptForJudge } from "@/lib/prompts";
import { VerdictSchema } from "@/lib/schema";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  movieId: z.string(),
  level: z.number().int().positive(),
  messages: z.array(z.any()),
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
  const system = buildJudgeSystem(movie, diff);
  const transcriptBlock = transcriptForJudge(
    parsed.data.messages as UIMessage[],
  );

  try {
    const { output: verdict } = await generateText({
      model: judgeModel(),
      output: Output.object({ schema: VerdictSchema }),
      messages: [
        {
          role: "system",
          content: system,
          providerOptions: {
            anthropic: { cacheControl: { type: "ephemeral" } },
          },
        },
        {
          role: "user",
          content: `The completed argument transcript follows. Render your verdict per the rubric for level ${diff.level}.\n\n${transcriptBlock}`,
        },
      ],
      maxOutputTokens: 4000,
      providerOptions: {
        anthropic: {
          thinking: { type: "adaptive" },
          effort: "medium",
        },
      },
    });

    return NextResponse.json(verdict);
  } catch (err) {
    console.error("judge error", err);
    return NextResponse.json(
      { error: "The judge is deliberating poorly. Try again." },
      { status: 500 },
    );
  }
}
