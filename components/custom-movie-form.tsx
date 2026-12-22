"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CustomMovieForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [year, setYear] = useState("");
  const [director, setDirector] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = title.trim().length > 0 && !submitting;

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    setSubmitting(true);
    const params = new URLSearchParams({ movie: "custom", title: t });
    const y = year.trim();
    const d = director.trim();
    if (y) params.set("year", y);
    if (d) params.set("director", d);
    router.push(`/play?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 border-t-2 border-[color:var(--ink)] pt-5"
    >
      <div className="flex items-baseline justify-between mb-3">
        <span className="display text-[0.95rem] tracking-[0.2em] text-[color:var(--ink)]">
          Your Own Picture
        </span>
        <span className="terminal text-[0.9rem] text-[color:var(--ink-soft)] italic">
          title required · year & director optional
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="terminal text-[0.85rem] uppercase tracking-[0.16em] text-[color:var(--ink-soft)]">
            Title
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Cats (2019)"
            maxLength={200}
            required
            className="parchment-input w-full !min-h-0 py-2"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3">
          <label className="flex flex-col gap-1">
            <span className="terminal text-[0.85rem] uppercase tracking-[0.16em] text-[color:var(--ink-soft)]">
              Year
            </span>
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{4}"
              value={year}
              onChange={(e) => setYear(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="2019"
              maxLength={4}
              className="parchment-input w-full !min-h-0 py-2"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="terminal text-[0.85rem] uppercase tracking-[0.16em] text-[color:var(--ink-soft)]">
              Director
            </span>
            <input
              type="text"
              value={director}
              onChange={(e) => setDirector(e.target.value)}
              placeholder="Tom Hooper"
              maxLength={120}
              className="parchment-input w-full !min-h-0 py-2"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!canSubmit}
            className="btn-gold whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ▶ Defend
          </button>
        </div>
      </div>
    </form>
  );
}
