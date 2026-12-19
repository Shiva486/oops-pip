import Link from "next/link";

import Pip from "@/components/Pip";
import SpeechBubble from "@/components/SpeechBubble";

// The Play screen's <main>. PlayScreen uses it too, so the placeholder and the
// real screen always lay out the same way. From 768 px the play area is
// centred vertically.
export const PLAY_MAIN_CLASS = "flex flex-1 flex-col gap-2 p-2 md:justify-center";

// Pip's row, still: idle Pip and a bubble with the thinking dots. Used while
// nothing is known yet (P6), at the same place as the real Pip and bubble.
export function PipRowPlaceholder() {
  return (
    <div className="flex min-h-[72px] items-center gap-2">
      <Pip mood="idle" still />
      <SpeechBubble text={null} />
    </div>
  );
}

// The Play screen before the event log is read: the same blocks as the first
// item's thinking phase (top bar, Pip's row, equation, visual box, prompt,
// verdict row), with everything but Pip and the bubble hidden. visibility:
// hidden keeps each block's size, so when the round appears nothing moves.
// Hidden blocks cannot be focused or tapped. The 🏠 link is real.
export default function PlayPlaceholder() {
  return (
    <main className={PLAY_MAIN_CLASS} aria-busy="true">
      <header className="flex h-16 items-center justify-between">
        <Link
          href="/"
          aria-label="Home"
          className="flex h-16 w-16 items-center justify-center rounded-3xl text-[2rem]"
        >
          <span aria-hidden="true">🏠</span>
        </Link>
        <div className="w-16" aria-hidden="true" />
      </header>
      <div className="flex flex-col gap-2">
        <PipRowPlaceholder />
        <div className="invisible h-16" aria-hidden="true" />
        <div className="invisible mx-auto h-[10rem] w-[21.5rem] max-w-full" aria-hidden="true" />
        <p className="invisible m-0 text-center text-[1.375rem] font-extrabold leading-tight" aria-hidden="true">
          Is Pip right?
        </p>
        <div className="invisible h-24" aria-hidden="true" />
      </div>
    </main>
  );
}
