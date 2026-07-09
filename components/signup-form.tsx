"use client";

import { useRef, useState } from "react";

import {
  TurnstileWidget,
  type TurnstileHandle,
} from "@/components/turnstile-widget";

export function SignupForm({ siteKey }: { siteKey: string }) {
  const turnstileRef = useRef<TurnstileHandle>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [phase, setPhase] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    token.length > 0 &&
    phase === "idle";

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    setPhase("submitting");
    setError(null);

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          turnstileToken: token,
        }),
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
          Petition Received
        </p>
        <p className="serif text-[1.05rem] leading-[1.55] mt-2">
          Your application is on the docket. If the editor finds you
          worthy, word will reach you at the address provided.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="terminal text-[0.85rem] uppercase tracking-[0.16em] text-[color:var(--ink-soft)]">
          Name
        </span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Henry Jones Jr."
          maxLength={120}
          required
          className="parchment-input w-full !min-h-0 py-2"
        />
      </label>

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
          {phase === "submitting" ? "Filing…" : "▶ Apply"}
        </button>
      </div>
    </form>
  );
}
