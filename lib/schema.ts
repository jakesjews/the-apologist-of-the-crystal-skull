import { z } from "zod";

export const DetectedDeviceSchema = z.object({
  name: z.string(),
  quote: z.string(),
  subtlety: z.number().describe("0 to 1"),
  counted: z.boolean(),
  note: z.string(),
});

export const DetectedFallacySchema = z.object({
  name: z.string(),
  quote: z.string(),
  subtlety: z.number().describe("0 to 1"),
  penalized: z.boolean(),
  note: z.string(),
});

export const VerdictSchema = z.object({
  winner: z.enum(["player", "jared", "draw"]),
  persuasion_score: z.number().describe("0 to 100"),
  subtlety_score: z.number().describe("0 to 1"),
  detected_devices: z.array(DetectedDeviceSchema),
  detected_fallacies: z.array(DetectedFallacySchema),
  penalties: z.number().describe("0 to 100"),
  jared_weakness_exploited: z.boolean(),
  verdict_prose: z.string(),
});

export type Verdict = z.infer<typeof VerdictSchema>;
