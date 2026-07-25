import { NextResponse } from "next/server";

const ELEVENLABS_BASE_URL = "https://api.elevenlabs.io/v1";
const DEFAULT_MODEL_ID = "eleven_multilingual_v2";
const OUTPUT_FORMAT = "mp3_44100_128";
const MAX_SPEECH_FILLERS = 1;
const FILLER_WORD_RE = /\b(?:u+h+s?|u+m+s?|e+r+m+|h+m+)\b[,.!?]?\s*/gi;
const TEXT_SPEAK_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bbtw\b/gi, "by the way"],
  [/\bbc\b/gi, "because"],
  [/\bdef\b/gi, "definitely"],
  [/\bprobs\b/gi, "probably"],
  [/\bidk\b/gi, "I don't know"],
  [/\brn\b/gi, "right now"],
  [/\baf\b/gi, "as fuck"],
  [/\btbh\b/gi, "to be honest"],
  [/\bimo\b/gi, "in my opinion"],
  [/\bngl\b/gi, "not gonna lie"],
  [/\bwtf\b/gi, "what the fuck"],
  [/(?:,\s*)?\blol\b[,.!?]?/gi, ""],
  [/(?:,\s*)?\blmao\b[,.!?]?/gi, ""],
];

const VOICE_SETTINGS = {
  stability: 0.4,
  similarity_boost: 0.8,
  style: 0.18,
  speed: 0.97,
  use_speaker_boost: true,
};

// The advocate voice is an instant clone built from a short sample, so high
// similarity and style amplification make it reproduce sibilant artifacts (a
// lisp the speaker doesn't have). Trading similarity for stability smooths them.
export const ADVOCATE_VOICE_SETTINGS = {
  stability: 0.6,
  similarity_boost: 0.55,
  style: 0,
  speed: 0.97,
  use_speaker_boost: false,
};

export function cleanSpeechText(text: string) {
  let speechText = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`>#]/g, "");

  for (const [pattern, replacement] of TEXT_SPEAK_REPLACEMENTS) {
    speechText = speechText.replace(pattern, replacement);
  }

  return speechText
    .replace(FILLER_WORD_RE, (() => {
      let count = 0;
      return (match: string) => {
        count += 1;
        return count <= MAX_SPEECH_FILLERS ? match : "";
      };
    })())
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/,\s*([.!?]|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 5_000);
}

// Streams ElevenLabs text-to-speech for the given voice back to the caller.
// Returns the audio stream on success, or a JSON error Response otherwise.
export async function synthesizeSpeech({
  text,
  voiceId,
  voiceSettings = VOICE_SETTINGS,
}: {
  text: string;
  voiceId: string | undefined;
  voiceSettings?: typeof VOICE_SETTINGS;
}) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const modelId = process.env.ELEVENLABS_MODEL_ID ?? DEFAULT_MODEL_ID;

  if (!apiKey || !voiceId) {
    return NextResponse.json(
      { error: "Server is not configured." },
      { status: 500 },
    );
  }

  const speech = cleanSpeechText(text);
  if (!speech) {
    return NextResponse.json({ error: "No speech text" }, { status: 400 });
  }

  const url = new URL(
    `${ELEVENLABS_BASE_URL}/text-to-speech/${encodeURIComponent(voiceId)}`,
  );
  url.searchParams.set("output_format", OUTPUT_FORMAT);

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "xi-api-key": apiKey,
      },
      body: JSON.stringify({
        text: speech,
        model_id: modelId,
        language_code: "en",
        voice_settings: voiceSettings,
      }),
    });
  } catch {
    return NextResponse.json(
      { error: "Speech service unavailable" },
      { status: 502 },
    );
  }

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json(
      { error: "Speech unavailable" },
      { status: upstream.status || 502 },
    );
  }

  return new Response(upstream.body, {
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "audio/mpeg",
      "cache-control": "private, no-store",
    },
  });
}
