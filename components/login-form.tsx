"use client";

import { useRef, useState } from "react";

import {
  TurnstileWidget,
  type TurnstileHandle,
} from "@/components/turnstile-widget";

export function LoginForm({ siteKey }: { siteKey: string }) {
  const turnstileRef = useRef<TurnstileHandle>(null);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [phase, setPhase] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const canSubmit =
    email.trim().length > 0 && token.length > 0 && phase === "idle";

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    setPhase("submitting");
    setError(null);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), turnstileToken: token }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Something went wrong");
      }
      setPhase("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setPhase("idle");
      setToken("");
      turnstileRef.current?.reset();
    }
  }

  if (phase === "done") {
    return (
      <div className="border-2 border-[color:var(--ink)] bg-[color:var(--paper)] p-5 shadow-[4px_4px_0_var(--ink)]">
        <p className="display text-[1.05rem] tracking-[0.12em] text-[color:var(--ink)]">
          Check Your Mail
        </p>
        <p className="serif text-[1.05rem] leading-[1.55] mt-2">
          If that address is on the approved list, a sign-in link is on
          its way. It expires in one hour.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="terminal text-[0.85rem] uppercase tracking-[0.16em] text-[color:var(--ink-soft)]">
          Email
        </span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="henry@marshall.edu"
          maxLength={254}
          required
          className="parchment-input w-full !min-h-0 py-2"
        />
      </label>

      <TurnstileWidget
        siteKey={siteKey}
        onToken={setToken}
        handle={turnstileRef}
      />

      {error && (
        <p className="terminal text-[0.9rem] text-[color:var(--atomic-red)]">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!canSubmit}
          className="btn-gold whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {phase === "submitting" ? "Requesting…" : "▶ Send Link"}
        </button>
      </div>
    </form>
  );
}
