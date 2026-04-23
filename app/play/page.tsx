import { randomUUID } from "node:crypto";

import GameBoard from "@/components/game-board";
import {
  CUSTOM_MOVIE_ID,
  type CustomMoviePayload,
  type Movie,
  MOVIES,
  getMovie,
} from "@/lib/movies";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    movie?: string | string[];
    title?: string | string[];
    year?: string | string[];
    director?: string | string[];
  }>;
};

function firstString(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" ? v : undefined;
}

export default async function Play({ searchParams }: PageProps) {
  const params = await searchParams;
  const movieParam = firstString(params.movie);

  let resolved: Movie;
  let custom: CustomMoviePayload | undefined;

  if (movieParam === CUSTOM_MOVIE_ID) {
    const title = firstString(params.title)?.trim();
    if (!title) {
      resolved = MOVIES[0];
    } else {
      const yearStr = firstString(params.year)?.trim();
      const parsedYear = yearStr ? Number.parseInt(yearStr, 10) : NaN;
      const year = Number.isFinite(parsedYear) && parsedYear > 0 ? parsedYear : undefined;
      const director = firstString(params.director)?.trim() || undefined;
      custom = { title, year, director };
      resolved = {
        id: CUSTOM_MOVIE_ID,
        title,
        year,
        director,
        locked: false,
      };
    }
  } else {
    resolved = (movieParam && getMovie(movieParam)) || MOVIES[0];
  }

  // Nonce per server render forces a fresh GameBoard instance each visit so the
  // opener always fires, even if the router cache would have preserved state.
  const nonce = randomUUID();

  return (
    <main className="relative z-10 w-full mx-auto max-w-5xl px-4 sm:px-6 py-4 sm:py-6 flex flex-col h-[100dvh] overflow-hidden">
      <GameBoard
        key={`${resolved.id}-${nonce}`}
        movie={resolved}
        custom={custom}
      />
    </main>
  );
}
