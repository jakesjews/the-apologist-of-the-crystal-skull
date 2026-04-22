import GameBoard from "@/components/game-board";

export default function Play() {
  return (
    <main className="relative z-10 w-full mx-auto max-w-5xl px-4 sm:px-6 py-4 sm:py-6 flex flex-col h-[100dvh] overflow-hidden">
      <GameBoard />
    </main>
  );
}
