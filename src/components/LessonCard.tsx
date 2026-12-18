import Link from "next/link";

import { ROUND_SIZE } from "@/lib/engine/planRound";
import type { MasteryState } from "@/lib/engine/mastery";
import type { Lesson } from "@/lib/math/types";

interface Props {
  lesson: Lesson;
  mastery: MasteryState;
  startHere: boolean;
}

// One tap opens Play. The bar shows the best credit of any finished round, and
// is hidden until one round is finished. Filled and empty cells differ by
// fill and by outline, so the bar does not rely on color.
export default function LessonCard({ lesson, mastery, startHere }: Props) {
  const credit = mastery.bestCredit;
  return (
    <Link
      href={`/play/${lesson.id}`}
      className="chunky chunky-surface flex min-h-[5.5rem] items-center gap-3 px-4 py-2"
    >
      <span className="text-[2.5rem] leading-none" aria-hidden="true">
        {lesson.icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[1.5rem] font-extrabold leading-tight">{lesson.name}</span>
        <span className="text-[1.25rem] leading-tight text-ink-soft">
          {lesson.grade}
        </span>
        {credit !== null && (
          <span className="flex flex-wrap items-center gap-x-2 text-[1.25rem] leading-tight">
            <span
              role="img"
              aria-label={`Best round: ${credit} of ${ROUND_SIZE}`}
              className="flex gap-[2px]"
            >
              {Array.from({ length: ROUND_SIZE }, (_, i) => (
                <span
                  key={i}
                  className={`h-4 w-2 rounded-sm border-2 border-ink ${
                    i < credit ? "bg-ink" : "bg-surface"
                  }`}
                />
              ))}
            </span>
            <span>
              {credit} of {ROUND_SIZE}
            </span>
          </span>
        )}
        {mastery.mastered && (
          <span className="text-[1.25rem] font-extrabold leading-tight">
            <span aria-hidden="true">⭐</span> Pip knows this!
          </span>
        )}
      </span>
      {startHere && (
        <span className="rounded-full border-2 border-ink bg-sun px-3 py-1 text-[1.25rem] font-extrabold leading-tight">
          Start here
        </span>
      )}
    </Link>
  );
}
