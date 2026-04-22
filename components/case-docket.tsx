"use client";

import Link from "next/link";
import { useState } from "react";

import type { Movie } from "@/lib/movies";

type Props = { movies: readonly Movie[] };

export function CaseDocket({ movies }: Props) {
  const [unhinged, setUnhinged] = useState(false);

  return (
    <div className="mt-10 border-t-2 border-[color:var(--ink)] pt-5">
      <div className="flex items-baseline justify-between mb-3">
        <span className="display text-[0.95rem] tracking-[0.2em] text-[color:var(--ink)]">
          Case Docket
        </span>
        <span className="terminal text-[0.95rem] text-[color:var(--ink-soft)]">
          {movies.length.toString().padStart(2, "0")} on file
        </span>
      </div>

      <label className="flex items-start gap-3 mb-4 cursor-pointer select-none group">
        <input
          type="checkbox"
          checked={unhinged}
          onChange={(e) => setUnhinged(e.target.checked)}
          className="mt-1 h-4 w-4 border-2 border-[color:var(--ink)] accent-[color:var(--atomic-red)] cursor-pointer shrink-0"
        />
        <span className="flex-1">
          <span className="display text-[0.9rem] tracking-[0.14em] text-[color:var(--ink)] uppercase block">
            Unhinged Mode
          </span>
          <span className="terminal text-[0.9rem] text-[color:var(--ink-soft)] block mt-0.5 leading-snug">
            No gloves. Jared takes it personally, and the ghostwriter hits
            back the same way. Not for the sensitive.
          </span>
        </span>
      </label>

      <ol className="flex flex-col">
        {movies.map((m, i) => (
          <li key={m.id}>
            <Link
              href={{
                pathname: "/play",
                query: unhinged
                  ? { movie: m.id, unhinged: "1" }
                  : { movie: m.id },
              }}
              className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-3 sm:gap-5 border-t border-dashed border-[color:var(--ink)] py-3 hover:bg-[color:var(--atomic-red)]/10 focus-visible:bg-[color:var(--atomic-red)]/10 focus:outline-none transition-colors"
            >
              <span className="terminal text-[1rem] text-[color:var(--ink-soft)] tabular-nums">
                №{(i + 1).toString().padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span className="display text-[0.95rem] sm:text-[1.05rem] tracking-[0.08em] text-[color:var(--ink)] group-hover:text-[color:var(--atomic-red)] group-focus-visible:text-[color:var(--atomic-red)] uppercase block leading-tight">
                  {m.title}
                </span>
                <span className="terminal text-[0.95rem] text-[color:var(--ink-soft)] block mt-0.5">
                  {m.year} · {m.director}
                </span>
              </span>
              <span
                className="display text-[0.85rem] tracking-[0.2em] text-[color:var(--ink-soft)] group-hover:text-[color:var(--atomic-red)] group-focus-visible:text-[color:var(--atomic-red)] whitespace-nowrap"
                aria-hidden
              >
                ▶ Defend
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
