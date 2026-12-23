"use client";

import { DefaultChatTransport, type UIMessage } from "ai";
import { useChat } from "@ai-sdk/react";
import { LoaderCircle, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  createArenaAnnouncer,
  type ArenaAnnouncer,
  type RoundLoser,
} from "@/lib/arena-announcer";
import {
  browserDictationSupported,
  createBrowserDictation,
  type BrowserDictation,
  type DictationStatus,
} from "@/lib/browser-dictation";
import { levelLabel } from "@/lib/difficulty";
import { type CustomMoviePayload, type Movie } from "@/lib/movies";
import type { Verdict } from "@/lib/schema";

import { JaredFace, JaredMood, moodFor, type MoodFrame } from "./jared-mood";

type Progress = { streak: number; humiliation: number };
const DEFAULT_PROGRESS: Progress = { streak: 0, humiliation: 0 };

type InlineVerdict = "pending" | Verdict | { error: string };
type SpeechStatus = "idle" | "loading" | "ready" | "playing" | "error";
type SpeechVoice = "jared" | "advocate";

const SPEECH_ENDPOINT: Record<SpeechVoice, string> = {
  jared: "/api/jared/speech",
  advocate: "/api/rebuttal/speech",
};

function makeId() {
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function messageText(m: UIMessage): string {
  return m.parts
    .filter((p) => p.type === "text")
    .map((p) => (p as { type: "text"; text: string }).text)
    .join("\n\n");
}

export default function GameBoard({
  movie,
  custom,
}: {
  movie: Movie;
  custom?: CustomMoviePayload;
}) {
  const [level, setLevel] = useState(1);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [openingStreaming, setOpeningStreaming] = useState(false);
  const [verdicts, setVerdicts] = useState<Record<string, InlineVerdict>>({});
  const [moodByMsg, setMoodByMsg] = useState<Record<string, MoodFrame>>({});
  const [speechByMsg, setSpeechByMsg] = useState<Record<string, SpeechStatus>>(
    {},
  );

  // Transport is intentionally stable across level changes — handleSubmit
  // passes the current level in the per-call body, so rebuilding the transport
  // (which would interrupt any in-flight stream) isn't needed.
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/jared",
        body: () => ({ movieId: movie.id, custom }),
      }),
    [movie.id, custom],
  );

  const { messages, sendMessage, status, setMessages, clearError } = useChat({
    transport,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentSpeechMsgRef = useRef<string | null>(null);
  const speechCacheRef = useRef<Record<string, string>>({});
  const announcerRef = useRef<ArenaAnnouncer | null>(null);

  const announcer = useCallback(() => {
    announcerRef.current ??= createArenaAnnouncer();
    return announcerRef.current;
  }, []);

  const primeAnnouncerAudio = useCallback(() => {
    announcer().prime();
  }, [announcer]);

  const stopAnnouncerAudio = useCallback(() => {
    announcerRef.current?.stop();
    announcerRef.current = null;
  }, []);

  const playRoundLossAnnouncer = useCallback(
    (loser: RoundLoser) => {
      announcer().play(loser);
    },
    [announcer],
  );

  const playSpeechUrl = useCallback((messageId: string, url: string) => {
    const previousId = currentSpeechMsgRef.current;
    audioRef.current?.pause();
    if (previousId && previousId !== messageId) {
      setSpeechByMsg((prev) =>
        prev[previousId] === "playing"
          ? { ...prev, [previousId]: "ready" }
          : prev,
      );
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    currentSpeechMsgRef.current = messageId;
    setSpeechByMsg((prev) => ({ ...prev, [messageId]: "playing" }));

    audio.addEventListener("ended", () => {
      if (audioRef.current === audio) {
        currentSpeechMsgRef.current = null;
        setSpeechByMsg((prev) => ({ ...prev, [messageId]: "ready" }));
      }
    });
    audio.addEventListener("error", () => {
      if (audioRef.current === audio) {
        currentSpeechMsgRef.current = null;
        setSpeechByMsg((prev) => ({ ...prev, [messageId]: "error" }));
      }
    });

    void audio.play().catch(() => {
      if (audioRef.current === audio) {
        currentSpeechMsgRef.current = null;
        setSpeechByMsg((prev) => ({ ...prev, [messageId]: "error" }));
      }
    });
  }, []);

  const speak = useCallback(
    async (messageId: string, text: string, voice: SpeechVoice) => {
      const cached = speechCacheRef.current[messageId];
      if (cached) {
        playSpeechUrl(messageId, cached);
        return;
      }

      setSpeechByMsg((prev) => ({ ...prev, [messageId]: "loading" }));
      try {
        const res = await fetch(SPEECH_ENDPOINT[voice], {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) throw new Error("speech unavailable");

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        speechCacheRef.current[messageId] = url;
        playSpeechUrl(messageId, url);
      } catch {
        setSpeechByMsg((prev) => ({ ...prev, [messageId]: "error" }));
      }
    },
    [playSpeechUrl],
  );

  useEffect(
    () => () => {
      audioRef.current?.pause();
      currentSpeechMsgRef.current = null;
      for (const url of Object.values(speechCacheRef.current)) {
        URL.revokeObjectURL(url);
      }
      stopAnnouncerAudio();
    },
    [stopAnnouncerAudio],
  );

  const openerControllerRef = useRef<AbortController | null>(null);
  const startOpener = useCallback(
    (atLevel: number) => {
      openerControllerRef.current?.abort();
      const controller = new AbortController();
      openerControllerRef.current = controller;
      (async () => {
        setOpeningStreaming(true);
        try {
          const res = await fetch("/api/jared/opening", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ movieId: movie.id, level: atLevel, custom }),
            signal: controller.signal,
          });
          if (!res.ok || !res.body) throw new Error("opening-unavailable");
          const id = makeId();
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let text = "";
          setMessages([
            { id, role: "assistant", parts: [{ type: "text", text: "" }] },
          ] as UIMessage[]);
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            text += decoder.decode(value, { stream: true });
            setMessages([
              { id, role: "assistant", parts: [{ type: "text", text }] },
            ] as UIMessage[]);
          }
        } catch {
          // aborted or network error; caller may retry
        } finally {
          if (openerControllerRef.current === controller) {
            openerControllerRef.current = null;
          }
          setOpeningStreaming(false);
        }
      })();
    },
    [movie.id, setMessages, custom],
  );

  useEffect(() => {
    // Defer the request until React's development-only effect replay settles,
    // so its setup/cleanup check does not start and immediately cancel a call.
    const timeout = window.setTimeout(() => startOpener(1), 0);

    return () => {
      window.clearTimeout(timeout);
      openerControllerRef.current?.abort();
    };
  }, [startOpener]);

  const busy =
    openingStreaming || status === "submitted" || status === "streaming";

  // Freeze each Jared message's mood to the one he had when it first appeared.
  useEffect(() => {
    const current = moodFor(progress.humiliation).frame;
    setMoodByMsg((prev) => {
      let next = prev;
      for (const m of messages) {
        if (m.role === "assistant" && next[m.id] === undefined) {
          if (next === prev) next = { ...prev };
          next[m.id] = current;
        }
      }
      return next;
    });
  }, [messages, progress.humiliation]);

  // Judge a single exchange (last Jared message + this player rebuttal), with
  // the earlier rounds along as context.
  // Key verdicts by the Jared-message id so the lookup survives whatever id
  // useChat's internal transport assigns to the user message.
  const judgeExchange = useCallback(
    async (
      earlier: UIMessage[],
      jaredMsg: UIMessage,
      playerMsg: UIMessage,
    ) => {
      const key = jaredMsg.id;
      setVerdicts((v) => ({ ...v, [key]: "pending" }));
      try {
        const res = await fetch("/api/judge", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            movieId: movie.id,
            level,
            messages: [...earlier, jaredMsg, playerMsg],
            custom,
          }),
        });
        if (!res.ok) throw new Error("judge unavailable");
        const verdict = (await res.json()) as Verdict;
        setVerdicts((v) => ({ ...v, [key]: verdict }));

        if (verdict.winner === "player") {
          playRoundLossAnnouncer("jared");
          setLevel((l) => l + 1);
          setProgress((p) => ({
            streak: p.streak + 1,
            humiliation: p.humiliation + Math.max(1, Math.round(level / 2)),
          }));
        } else if (verdict.winner === "jared") {
          playRoundLossAnnouncer("player");
          setProgress((p) => ({ ...p, streak: 0 }));
        }
      } catch (err) {
        setVerdicts((v) => ({
          ...v,
          [key]: {
            error: err instanceof Error ? err.message : "judge error",
          },
        }));
      }
    },
    [movie.id, level, custom, playRoundLossAnnouncer],
  );

  const [draft, setDraft] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [dictationSupported, setDictationSupported] = useState(false);
  const [dictationStatus, setDictationStatus] =
    useState<DictationStatus>("idle");
  const [dictationError, setDictationError] = useState<string | null>(null);
  const draftRef = useRef("");
  const dictationRef = useRef<BrowserDictation | null>(null);
  const ghostwriteControllerRef = useRef<AbortController | null>(null);

  const updateDraft = useCallback((nextDraft: string) => {
    draftRef.current = nextDraft;
    setDraft(nextDraft);
  }, []);

  const dictation = useCallback(() => {
    dictationRef.current ??= createBrowserDictation({
      currentText: () => draftRef.current,
      onError: setDictationError,
      onStatus: setDictationStatus,
      onText: updateDraft,
    });
    return dictationRef.current;
  }, [updateDraft]);

  useEffect(() => {
    setDictationSupported(browserDictationSupported());
    return () => {
      dictationRef.current?.stop({ abort: true });
      dictationRef.current = null;
    };
  }, []);

  const stopDictation = useCallback(
    ({ abort = false }: { abort?: boolean } = {}) => {
      dictationRef.current?.stop({ abort });
    },
    [],
  );

  const toggleDictation = useCallback(() => {
    const activeDictation = dictation();
    if (activeDictation.listening()) {
      activeDictation.stop();
      return;
    }

    activeDictation.start();
  }, [dictation]);

  const requestGhostwrite = useCallback(() => {
    if (busy || drafting) return;
    const lastJared = [...messages]
      .reverse()
      .find((m) => m.role === "assistant");
    if (!lastJared) return;

    stopDictation({ abort: true });
    ghostwriteControllerRef.current?.abort();
    const controller = new AbortController();
    ghostwriteControllerRef.current = controller;

    (async () => {
      setDrafting(true);
      updateDraft("");
      try {
        const res = await fetch("/api/rebuttal", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            movieId: movie.id,
            level,
            messages,
            custom,
          }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error("rebuttal-unavailable");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let text = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          text += decoder.decode(value, { stream: true });
          updateDraft(text);
        }
      } catch {
        // aborted or network error; leave whatever was streamed so user can edit
      } finally {
        if (ghostwriteControllerRef.current === controller) {
          ghostwriteControllerRef.current = null;
        }
        setDrafting(false);
      }
    })();
  }, [
    busy,
    drafting,
    messages,
    movie.id,
    level,
    custom,
    stopDictation,
    updateDraft,
  ]);

  useEffect(
    () => () => {
      ghostwriteControllerRef.current?.abort();
    },
    [],
  );

  const canGhostwrite =
    !busy &&
    !drafting &&
    messages.length > 0 &&
    messages[messages.length - 1]?.role === "assistant";
  const canDictate =
    dictationSupported &&
    !busy &&
    !drafting &&
    messages.length > 0 &&
    messages[messages.length - 1]?.role === "assistant";
  const dictationActive = dictationStatus === "listening";
  const dictationLabel = dictationActive
    ? "Listening"
    : dictationStatus === "error"
      ? "Retry dictation"
      : "Dictate";
  const dictationTitle = dictationActive
    ? "Stop dictation"
    : dictationError ||
      (dictationSupported
        ? "Dictate your rebuttal"
        : "Dictation is not supported in this browser");

  const handleSubmit = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || busy) return;
      stopDictation();
      clearError();
      primeAnnouncerAudio();

      const lastJared = [...messages]
        .reverse()
        .find((m) => m.role === "assistant");
      const playerMsg: UIMessage = {
        id: makeId(),
        role: "user",
        parts: [{ type: "text", text }],
      } as UIMessage;

      if (lastJared) {
        const earlier = messages.slice(0, messages.indexOf(lastJared));
        void judgeExchange(earlier, lastJared, playerMsg);
      }
      void sendMessage(
        { text },
        { body: { movieId: movie.id, level, custom } },
      );
      updateDraft("");
    },
    [
      movie.id,
      busy,
      clearError,
      judgeExchange,
      level,
      messages,
      sendMessage,
      custom,
      primeAnnouncerAudio,
      stopDictation,
      updateDraft,
    ],
  );

  const forfeit = useCallback(() => {
    setMessages([] as UIMessage[]);
    setVerdicts({});
    setMoodByMsg({});
    setSpeechByMsg({});
    audioRef.current?.pause();
    stopAnnouncerAudio();
    stopDictation({ abort: true });
    currentSpeechMsgRef.current = null;
    for (const url of Object.values(speechCacheRef.current)) {
      URL.revokeObjectURL(url);
    }
    speechCacheRef.current = {};
    clearError();
    setLevel(1);
    setProgress(DEFAULT_PROGRESS);
    startOpener(1);
  }, [
    clearError,
    setMessages,
    startOpener,
    stopAnnouncerAudio,
    stopDictation,
  ]);

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      <header className="flex items-center justify-between gap-3 flex-wrap border-b-2 border-[color:var(--ink)] pb-2 shrink-0">
        <div className="flex items-baseline gap-3">
          <Link
            href="/"
            className="terminal text-[1rem] text-[color:var(--ink-soft)] hover:text-[color:var(--atomic-red)]"
          >
            ← Masthead
          </Link>
          <span className="tag tag-ember">
            Lv {level.toString().padStart(2, "0")}
          </span>
          <span className="display text-[1rem] hidden sm:inline">
            {levelLabel(level)}
          </span>
          <span className="terminal text-[1rem] text-[color:var(--ink-soft)]">
            Streak{" "}
            <span className="text-[color:var(--atomic-red)] font-bold">
              {progress.streak.toString().padStart(2, "0")}
            </span>
          </span>
        </div>
        <JaredMood humiliation={progress.humiliation} busy={busy} />
      </header>

      {/* Terminal transcript */}
      <div className="terminal-frame flex-1 flex flex-col min-h-0">
        <div className="terminal-chyron shrink-0">
          <span className="flex items-center gap-2">
            <span className="dot" />
            Intercepting Jared
          </span>
          <span>vs. {movie.title}</span>
        </div>
        <Conversation className="flex-1 min-h-0">
          <ConversationContent className="!px-5 !py-5 !gap-5">
            {messages.length === 0 ? (
              <div className="terminal text-[color:var(--terminal-green)] text-center opacity-60">
                …awaiting signal…
              </div>
            ) : null}
            {messages.map((m, i) => {
              const text = messageText(m);
              const isLast = i === messages.length - 1;
              if (m.role === "assistant") {
                const frame = moodByMsg[m.id] ?? 1;
                const speechStatus = speechByMsg[m.id] ?? "idle";
                const speechDisabled =
                  !text.trim() || speechStatus === "loading" || (busy && isLast);
                return (
                  <Message key={m.id} from="assistant" className="!max-w-full">
                    <div className="flex gap-3 items-start">
                      <JaredFace
                        frame={frame}
                        size={44}
                        className="shrink-0 border border-[color:var(--terminal-green)]/40 bg-[color:var(--terminal-bg-2)]"
                      />
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="speaker-label speaker-label--jared">
                            ▌ JARED
                          </span>
                          <button
                            type="button"
                            aria-label={
                              speechStatus === "error"
                                ? "Retry Jared voice"
                                : speechStatus === "playing"
                                  ? "Replay Jared voice"
                                  : "Play Jared voice"
                            }
                            title={
                              speechStatus === "error"
                                ? "Retry Jared voice"
                                : speechStatus === "playing"
                                  ? "Replay Jared voice"
                                  : "Play Jared voice"
                            }
                            onClick={() => void speak(m.id, text, "jared")}
                            disabled={speechDisabled}
                            className="voice-button"
                            data-state={speechStatus}
                          >
                            {speechStatus === "loading" ? (
                              <LoaderCircle aria-hidden size={16} />
                            ) : speechStatus === "error" ? (
                              <VolumeX aria-hidden size={16} />
                            ) : (
                              <Volume2 aria-hidden size={16} />
                            )}
                          </button>
                        </div>
                        <MessageContent className="!bg-transparent !p-0">
                          <div className="bubble-jared">
                            <MessageResponse>{text}</MessageResponse>
                            {busy && isLast ? (
                              <span className="typewriter-caret" />
                            ) : null}
                          </div>
                        </MessageContent>
                      </div>
                    </div>
                  </Message>
                );
              }
              const prev = messages[i - 1];
              const v =
                prev && prev.role === "assistant"
                  ? verdicts[prev.id]
                  : undefined;
              const speechStatus = speechByMsg[m.id] ?? "idle";
              const speechDisabled =
                !text.trim() || speechStatus === "loading";
              return (
                <Message key={m.id} from="user" className="!max-w-full !ml-0">
                  <div className="flex flex-col gap-1 w-full">
                    <div className="flex items-center gap-2">
                      <span className="speaker-label speaker-label--player">
                        ▌ YOU
                      </span>
                      <button
                        type="button"
                        aria-label={
                          speechStatus === "error"
                            ? "Retry your voice"
                            : speechStatus === "playing"
                              ? "Replay your voice"
                              : "Play your voice"
                        }
                        title={
                          speechStatus === "error"
                            ? "Retry your voice"
                            : speechStatus === "playing"
                              ? "Replay your voice"
                              : "Play your voice"
                        }
                        onClick={() => void speak(m.id, text, "advocate")}
                        disabled={speechDisabled}
                        className="voice-button voice-button--player"
                        data-state={speechStatus}
                      >
                        {speechStatus === "loading" ? (
                          <LoaderCircle aria-hidden size={16} />
                        ) : speechStatus === "error" ? (
                          <VolumeX aria-hidden size={16} />
                        ) : (
                          <Volume2 aria-hidden size={16} />
                        )}
                      </button>
                    </div>
                    <MessageContent className="!bg-transparent !p-0 !rounded-none">
                      <div className="bubble-player whitespace-pre-wrap">
                        {text}
                      </div>
                    </MessageContent>
                    <VerdictStrip verdict={v} />
                  </div>
                </Message>
              );
            })}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      </div>

      {/* Transmit */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(draft);
        }}
        className="flex flex-col gap-2 shrink-0"
      >
        <textarea
          className="parchment-input min-h-[88px] w-full"
          placeholder={
            drafting
              ? "…ghostwriter drafting…"
              : dictationActive
                ? "…listening…"
                : "Rebut."
          }
          value={draft}
          onChange={(e) => updateDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              handleSubmit(draft);
            }
          }}
          disabled={busy || drafting}
        />
        <div className="flex items-center justify-between gap-x-3 gap-y-2 flex-wrap">
          <button
            type="button"
            onClick={forfeit}
            className="terminal text-[0.95rem] text-[color:var(--ink-soft)] hover:text-[color:var(--atomic-red)] uppercase whitespace-nowrap"
          >
            ☠ Forfeit
          </button>
          <div className="flex items-center gap-x-3 gap-y-2 flex-wrap justify-end ml-auto">
            <button
              type="button"
              onClick={toggleDictation}
              disabled={!canDictate && !dictationActive}
              aria-pressed={dictationActive}
              title={dictationTitle}
              className={`terminal inline-flex items-center gap-1.5 text-[0.95rem] uppercase whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                dictationActive
                  ? "text-[color:var(--atomic-red)] hover:text-[color:var(--atomic-red)]"
                  : "text-[color:var(--ink-soft)] hover:text-[color:var(--atomic-red)]"
              }`}
            >
              {dictationActive ? (
                <MicOff aria-hidden size={15} />
              ) : (
                <Mic aria-hidden size={15} />
              )}
              {dictationLabel}
            </button>
            <button
              type="button"
              onClick={requestGhostwrite}
              disabled={!canGhostwrite}
              className="terminal text-[0.95rem] text-[color:var(--ink-soft)] hover:text-[color:var(--atomic-red)] uppercase whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {drafting ? "…drafting…" : "✎ Reply for me"}
            </button>
            <button
              type="submit"
              disabled={busy || drafting || !draft.trim()}
              className="btn-gold whitespace-nowrap"
            >
              ▶ Transmit
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function VerdictStrip({ verdict }: { verdict: InlineVerdict | undefined }) {
  const [open, setOpen] = useState(false);

  if (!verdict) return null;
  if (verdict === "pending") {
    return (
      <div className="terminal text-[0.9rem] text-[color:var(--terminal-amber)] mt-1 uppercase tracking-[0.14em] opacity-70">
        …judge reading back…
      </div>
    );
  }
  if ("error" in verdict) {
    return (
      <div className="terminal text-[0.9rem] text-[color:var(--atomic-red)] mt-1 uppercase tracking-[0.14em]">
        judge silent
      </div>
    );
  }

  const won = verdict.winner === "player";
  const tone = won
    ? "var(--radium)"
    : verdict.winner === "jared"
      ? "var(--atomic-red)"
      : "var(--terminal-amber)";
  const label =
    verdict.winner === "player"
      ? "Won"
      : verdict.winner === "jared"
        ? "Lost"
        : "Draw";

  const { detected_devices: devices, detected_fallacies: fallacies } = verdict;
  const deviceLabel =
    devices.length === 1 ? "1 device" : devices.length ? `${devices.length} devices` : "";
  const fallacyLabel =
    fallacies.length === 1 ? "1 fallacy" : fallacies.length ? `${fallacies.length} fallacies` : "";
  const summary = [deviceLabel, fallacyLabel].filter(Boolean).join(" · ");
  const hasBreakdown = devices.length + fallacies.length > 0;
  const hasFallacies = fallacies.length > 0;

  return (
    <div
      className="mt-1 border border-dashed px-2 py-1 flex flex-col gap-1"
      style={{ borderColor: tone }}
    >
      <div className="flex items-center gap-3 flex-wrap">
        <span
          className="display text-[0.85rem] tracking-[0.1em]"
          style={{ color: tone }}
        >
          {label} · {Math.round(verdict.persuasion_score)}
        </span>
        {hasFallacies ? (
          <span className="terminal text-[0.95rem] text-[color:var(--terminal-amber)] uppercase tracking-[0.1em]">
            Fallacy subtlety {Math.round(verdict.subtlety_score * 100)}
          </span>
        ) : null}
        {verdict.jared_weakness_exploited ? (
          <span className="display text-[0.75rem] text-[color:var(--atomic-red)] tracking-[0.1em]">
            ★ Outread him
          </span>
        ) : null}
        <span className="serif italic text-[0.95rem] text-[color:var(--terminal-amber)] basis-full sm:basis-auto">
          {verdict.verdict_prose}
        </span>
      </div>
      {hasBreakdown ? (
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger
            className="terminal uppercase tracking-[0.12em] text-[0.75rem] text-[color:var(--terminal-amber)] opacity-80 hover:opacity-100 inline-flex items-center gap-1.5 w-full sm:w-auto min-h-[40px] sm:min-h-0 sm:mt-0 mt-1 pt-1 sm:pt-0 border-t border-dashed sm:border-t-0 border-[color:var(--terminal-amber)]/30 -mx-2 sm:mx-0 px-2 sm:px-0 text-left"
            aria-label={open ? "Hide breakdown" : "Show breakdown"}
          >
            <span aria-hidden>{open ? "▾" : "▸"}</span>
            <span>{summary}</span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="grid gap-3 sm:grid-cols-2 pt-2 mt-1 border-t border-dashed border-[color:var(--terminal-amber)]/30 -mx-2 px-2">
              {devices.length ? (
                <BreakdownSection title="Devices">
                  {devices.map((d, i) => (
                    <BreakdownItem
                      key={`d-${i}`}
                      name={d.name}
                      color="var(--radium)"
                      dim={false}
                      quote={d.quote}
                      note={d.note}
                    />
                  ))}
                </BreakdownSection>
              ) : null}
              {fallacies.length ? (
                <BreakdownSection title="Fallacies">
                  {fallacies.map((f, i) => (
                    <BreakdownItem
                      key={`f-${i}`}
                      name={f.name}
                      status={f.penalized ? "penalized" : "clean"}
                      color={
                        f.penalized ? "var(--atomic-red)" : "var(--terminal-amber)"
                      }
                      dim={false}
                      subtlety={f.subtlety}
                      quote={f.quote}
                      note={f.note}
                    />
                  ))}
                </BreakdownSection>
              ) : null}
            </div>
          </CollapsibleContent>
        </Collapsible>
      ) : null}
    </div>
  );
}

function BreakdownSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h4 className="display text-[0.7rem] tracking-[0.16em] text-[color:var(--terminal-amber)] uppercase mb-1 opacity-80">
        {title}
      </h4>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

function BreakdownItem({
  name,
  status,
  color,
  dim,
  subtlety,
  quote,
  note,
}: {
  name: string;
  status?: string;
  color: string;
  dim: boolean;
  subtlety?: number;
  quote: string;
  note: string;
}) {
  const pct =
    typeof subtlety === "number"
      ? Math.max(0, Math.min(100, Math.round(subtlety * 100)))
      : null;
  return (
    <li
      className={`flex flex-col gap-1 py-1.5 border-t border-dashed border-[color:var(--terminal-amber)]/20 first:border-t-0 ${dim ? "opacity-60" : ""}`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span
          className="terminal uppercase tracking-[0.1em] text-[0.8rem]"
          style={{ color }}
        >
          {name}
        </span>
        {status ? (
          <span
            className="terminal uppercase tracking-[0.1em] text-[0.7rem] opacity-80"
            style={{ color }}
          >
            · {status}
          </span>
        ) : null}
        {pct !== null ? (
          <>
            <div
              className="relative h-1 w-16 overflow-hidden"
              style={{ backgroundColor: "color-mix(in srgb, var(--terminal-amber) 15%, transparent)" }}
              aria-hidden
            >
              <div
                className="absolute inset-y-0 left-0"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
            <span
              className="terminal text-[0.7rem] tracking-[0.1em]"
              style={{ color }}
            >
              {pct}%
            </span>
          </>
        ) : null}
      </div>
      <blockquote className="serif italic text-[0.9rem] text-[color:var(--terminal-amber)] line-clamp-2 sm:line-clamp-3">
        &ldquo;{quote}&rdquo;
      </blockquote>
      {note ? (
        <p className="terminal text-[0.7rem] uppercase tracking-[0.08em] text-[color:var(--terminal-amber)] opacity-60 hidden sm:block">
          {note}
        </p>
      ) : null}
    </li>
  );
}
