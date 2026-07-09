import Link from "next/link";

import { CustomMovieForm } from "@/components/custom-movie-form";
import { DocketTheme } from "@/components/docket-theme";
import { MOVIES } from "@/lib/movies";

export default function Home() {
  return (
    <main className="relative z-10 flex-1 w-full mx-auto max-w-3xl px-6 pt-8 pb-24">
      <DocketTheme />
      <div className="flex items-end justify-between border-b-2 border-[color:var(--ink)] pb-2 terminal text-[color:var(--ink)]">
        <span className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 bg-[color:var(--atomic-red)] border border-[color:var(--ink)]" />
          Vol. I — No. 001
        </span>
        <span>Price: 5¢</span>
      </div>

      <section className="relative mt-4 border-2 border-[color:var(--ink)] bg-[color:var(--paper)] shadow-[6px_6px_0_var(--ink)] overflow-hidden">
        <div className="absolute -top-6 -right-6 w-32 h-32 rotate-12 pointer-events-none">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <g
              fill="var(--atomic-red)"
              stroke="var(--ink)"
              strokeWidth="1.5"
            >
              <polygon points="50,2 56,40 95,46 58,58 68,98 50,68 32,98 42,58 5,46 44,40" />
            </g>
            <text
              x="50"
              y="48"
              fill="var(--paper)"
              fontFamily="Bungee, Impact"
              fontSize="11"
              textAnchor="middle"
            >
              ISSUE
            </text>
            <text
              x="50"
              y="62"
              fill="var(--paper)"
              fontFamily="Bungee, Impact"
              fontSize="15"
              textAnchor="middle"
            >
              №1
            </text>
          </svg>
        </div>

        <div className="relative p-6 sm:p-10">
          <h1
            className="display-outline leading-[0.9] text-[color:var(--atomic-red)]"
            style={{
              textShadow:
                "-1px -1px 0 var(--ink), 1px 1px 0 var(--ink), 3px 3px 0 var(--ink)",
            }}
          >
            <span
              className="block"
              style={{ fontSize: "clamp(2rem, 7vw, 4rem)" }}
            >
              The
            </span>
            <span
              className="block"
              style={{ fontSize: "clamp(2.8rem, 10vw, 6rem)" }}
            >
              Apologist
            </span>
          </h1>
          <div className="mt-3 border-t-2 border-b-2 border-[color:var(--ink)] py-1.5 display text-[0.95rem] text-[color:var(--ink)] tracking-[0.2em]">
            Select Your Defendant
          </div>

          <div className="mt-8 max-w-[44ch]">
            <p className="serif text-[1.1rem] leading-[1.55]">
              There is a man named <strong>JARED</strong>. Jared does not
              care for the picture. Jared does not care for <em>any</em>{" "}
              picture you care for. He has seen it. His certainty was
              handed to him. His instrument is contempt.
            </p>
            <p className="serif text-[1.08rem] leading-[1.55] mt-3">
              You speak for the film. A judge, silent and impartial, will
              rule. The signal gets harder to hold with every round.
            </p>
          </div>

          <div className="mt-10 border-t-2 border-[color:var(--ink)] pt-5">
            <div className="flex items-baseline justify-between mb-3">
              <span className="display text-[0.95rem] tracking-[0.2em] text-[color:var(--ink)]">
                Case Docket
              </span>
              <span className="terminal text-[0.95rem] text-[color:var(--ink-soft)]">
                {MOVIES.length.toString().padStart(2, "0")} on file
              </span>
            </div>

            <ol className="flex flex-col">
              {MOVIES.map((m, i) => (
                <li key={m.id}>
                  <Link
                    href={{ pathname: "/play", query: { movie: m.id } }}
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

          <CustomMovieForm />
        </div>
      </section>
    </main>
  );
}
