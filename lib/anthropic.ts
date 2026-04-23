import "server-only";

import { createAnthropic } from "@ai-sdk/anthropic";

const apiKey = process.env.ANTHROPIC_API_KEY;

const anthropic = createAnthropic({
  apiKey: apiKey ?? "",
});

export const JARED_MODEL_ID = "claude-opus-4-7";
export const JUDGE_MODEL_ID = "claude-opus-4-7";

export function jaredModel() {
  return anthropic(JARED_MODEL_ID);
}

export function judgeModel() {
  return anthropic(JUDGE_MODEL_ID);
}

export function assertAnthropicKey() {
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured on the server.");
  }
}
