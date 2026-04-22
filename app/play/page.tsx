import GameBoard from "@/components/game-board";
import { getMovie, MOVIES } from "@/lib/movies";

type PageProps = {
  searchParams: Promise<{ movie?: string | string[] }>;
};

export default async function Play({ searchParams }: PageProps) {
  const { movie } = await searchParams;
  const requested = Array.isArray(movie) ? movie[0] : movie;
  const resolved = (requested && getMovie(requested)) || MOVIES[0];

  return (
    <main className="relative z-10 w-full mx-auto max-w-5xl px-4 sm:px-6 py-4 sm:py-6 flex flex-col h-[100dvh] overflow-hidden">
      <GameBoard key={resolved.id} movieId={resolved.id} />
    </main>
  );
}
