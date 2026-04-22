"use client";

// Sprite indices in /jared.png (4 cols × 2 rows):
//   0: neutral-talking    1: smirk/smug       2: gritted-teeth snarl    3: shouting
//   4: sad/worried         5: crying            6: shocked wide-eyes       7: (empty)
export type MoodFrame = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const MOODS: Array<{ threshold: number; label: string; frame: MoodFrame }> = [
  { threshold: 0, label: "Smug", frame: 1 },
  { threshold: 4, label: "Irritable", frame: 0 },
  { threshold: 10, label: "Spiteful", frame: 2 },
  { threshold: 20, label: "Seething", frame: 3 },
  { threshold: 35, label: "Humiliated", frame: 6 },
  { threshold: 60, label: "Grass-Bound", frame: 5 },
];

const COL_POS = ["0%", "33.333%", "66.667%", "100%"];
const ROW_POS = ["0%", "100%"];

function framePosition(frame: MoodFrame): string {
  const col = frame % 4;
  const row = Math.floor(frame / 4);
  return `${COL_POS[col]} ${ROW_POS[row]}`;
}

export function moodFor(humiliation: number) {
  return (
    [...MOODS].reverse().find((m) => humiliation >= m.threshold) ?? MOODS[0]
  );
}

export function JaredFace({
  frame,
  size = 40,
  className = "",
}: {
  frame: MoodFrame;
  size?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={className}
      style={{
        width: size,
        height: size,
        backgroundImage: "url(/jared.png)",
        backgroundSize: "400% 200%",
        backgroundPosition: framePosition(frame),
        backgroundRepeat: "no-repeat",
        imageRendering: "auto",
      }}
    />
  );
}

export function JaredMood({
  humiliation,
  busy,
}: {
  humiliation: number;
  busy: boolean;
}) {
  const mood = moodFor(humiliation);

  return (
    <div className="border-2 border-[color:var(--ink)] bg-[color:var(--paper)] pr-3 flex items-center gap-3 shadow-[3px_3px_0_var(--ink)]">
      <JaredFace
        frame={mood.frame}
        size={48}
        className="bg-[color:var(--paper-edge)] border-r-2 border-[color:var(--ink)] shrink-0"
      />
      <div className="flex flex-col leading-tight py-1">
        <span className="terminal text-[0.78rem] tracking-[0.2em] text-[color:var(--ink-muted)] uppercase flex items-center gap-2">
          Subject
          {busy ? (
            <span
              className="inline-block w-2 h-2 bg-[color:var(--atomic-red)]"
              style={{ animation: "rec-pulse 1.3s ease-in-out infinite" }}
            />
          ) : null}
        </span>
        <span className="display text-[1rem] tracking-[0.06em]">
          Jared · {mood.label}
        </span>
      </div>
    </div>
  );
}
