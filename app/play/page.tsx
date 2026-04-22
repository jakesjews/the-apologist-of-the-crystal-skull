import { randomUUID } from "node:crypto";

import GameBoard from "@/components/game-board";
import { getMovie, MOVIES } from "@/lib/movies";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    movie?: string | string[];
    unhinged?: string | string[];
  }>;
};

export default async function Play({ searchParams }: PageProps) {
  const { movie, unhinged } = await searchParams;
  const requested = Array.isArray(movie) ? movie[0] : movie;
  const resolved = (requested && getMovie(requested)) || MOVIES[0];
  const unhingedFlag = (Array.isArray(unhinged) ? unhinged[0] : unhinged) === "1";
  // Nonce per server render forces a fresh GameBoard instance each visit so the
  // opener always fires, even if the router cache would have preserved state.
  const nonce = randomUUID();

  return (
    <main className="relative z-10 w-full mx-auto max-w-5xl px-4 sm:px-6 py-4 sm:py-6 flex flex-col h-[100dvh] overflow-hidden">
      <GameBoard
        key={`${resolved.id}-${unhingedFlag ? "u" : "s"}-${nonce}`}
        movieId={resolved.id}
        unhinged={unhingedFlag}
      />
    </main>
  );
}
