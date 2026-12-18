"use client";

import confetti from "canvas-confetti";
import Link from "next/link";
import { useEffect } from "react";

import Pip from "@/components/Pip";
import { MASTERY_CATCHES } from "@/lib/engine/mastery";
import type { RoundSummary } from "@/lib/engine/mastery";
import type { Lesson, LessonMistakeId } from "@/lib/math/types";

interface Props {
  lesson: Lesson;
  summary: RoundSummary;
  onPlayAgain: () => void;
}

export const MASTERED_LINE = "Pip learned the trick!";
export const NOT_MASTERED_LINE = "Pip is getting it!";

const CONFETTI_MS = 1500;

// One short tip for each mistake, keyed by id (no `if` on a lesson id).
const TIPS: Record<LessonMistakeId, string> = {
  countStart: "Start at the bigger number",
  countExtra: "Hop only the small number",
  forgotLeftover: "Don't forget the leftover",
  addedWhole: "Only add what is left",
  smallerFromBigger: "Take away to ten first",
  stoppedAtTen: "Keep going after ten",
};

const BUTTON =
  "chunky flex w-full items-center justify-center gap-2 text-[1.75rem] font-extrabold text-ink";

// Confetti for 1.5 s when this round is mastered, unless the child has asked
// for less motion. The cleanup stops it if the screen goes away first.
function useConfetti(run: boolean) {
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const end = Date.now() + CONFETTI_MS;
    let frame = 0;
    const tick = () => {
      confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
      confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
      if (Date.now() < end) frame = window.requestAnimationFrame(tick);
    };
    tick();
    return () => {
      window.cancelAnimationFrame(frame);
      confetti.reset();
    };
  }, [run]);
}

export default function RoundEnd({ lesson, summary, onPlayAgain }: Props) {
  useConfetti(summary.mastered);

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <Pip mood={summary.mastered ? "glowing" : "happy"} size={96} />
      <h1 className="m-0 text-[1.75rem] font-extrabold leading-tight">
        {summary.mastered ? `${MASTERED_LINE} ⭐` : NOT_MASTERED_LINE}
      </h1>
      <p className="m-0 text-[1.375rem] leading-tight">You helped {summary.credit} times</p>
      <ul className="m-0 flex w-full list-none flex-col gap-2 p-0 text-left">
        {lesson.mistakeIds.map((id) => {
          const done = (summary.catches[id] ?? 0) >= MASTERY_CATCHES;
          return (
            <li key={id} className="flex items-start gap-3 text-[1.25rem] leading-tight">
              <span aria-hidden="true" className="w-6 text-center font-extrabold">
                {done ? "✓" : "◔"}
              </span>
              <span className="flex flex-col">
                <span>{TIPS[id]}</span>
                {!done && (
                  <span className="text-ink-soft">Still practising</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={onPlayAgain}
        className={`${BUTTON} chunky-primary h-24`}
      >
        Play again ➜
      </button>
      <Link
        href="/"
        className={`${BUTTON} chunky-surface h-16`}
      >
        <span aria-hidden="true">🏠</span> Pick a trick
      </Link>
    </section>
  );
}
