"use client";

import { useEffect, useRef } from "react";

export function DocketTheme() {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.4;
    let disposed = false;

    const tryPlay = () => {
      audio.play().catch(() => {
        // Autoplay blocked — start on the first interaction instead.
        if (disposed) return;
        window.addEventListener("pointerdown", tryPlay, { once: true });
        window.addEventListener("keydown", tryPlay, { once: true });
      });
    };

    tryPlay();

    return () => {
      disposed = true;
      window.removeEventListener("pointerdown", tryPlay);
      window.removeEventListener("keydown", tryPlay);
      audio.pause();
    };
  }, []);

  return <audio ref={audioRef} src="/docket-theme.mp3" loop preload="auto" />;
}
