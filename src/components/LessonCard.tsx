import Link from "next/link";

import type { Lesson } from "@/lib/math/types";

interface Props {
  lesson: Lesson;
  startHere: boolean;
}

// One tap opens Play. Progress (the bar and the star) comes in H6.
export default function LessonCard({ lesson, startHere }: Props) {
  return (
    <Link
      href={`/play/${lesson.id}`}
      className="flex min-h-[88px] items-center gap-3 rounded-2xl border-4 border-[var(--ink)] bg-white px-4 py-2"
    >
      <span className="text-[40px] leading-none" aria-hidden="true">
        {lesson.icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[24px] font-bold leading-tight">{lesson.name}</span>
        <span className="text-[20px] leading-tight text-[var(--ink-secondary)]">
          {lesson.grade}
        </span>
      </span>
      {startHere && (
        <span className="rounded-full bg-[var(--highlight)] px-3 py-1 text-[20px] font-bold leading-tight">
          Start here
        </span>
      )}
    </Link>
  );
}
