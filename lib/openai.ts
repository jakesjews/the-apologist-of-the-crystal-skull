import "server-only";

import { createOpenAI } from "@ai-sdk/openai";

const apiKey = process.env.OPENAI_API_KEY;

const openai = createOpenAI({
  apiKey: apiKey ?? "",
});

export const JUDGE_MODEL_ID = "gpt-5.4-mini";

export function judgeModel() {
  return openai(JUDGE_MODEL_ID);
}

export function judgeWebSearchTool() {
  return openai.tools.webSearch({
    searchContextSize: "low",
  });
}

export function assertOpenAIKey() {
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured on the server.");
  }
}
