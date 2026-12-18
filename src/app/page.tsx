"use client";

import Link from "next/link";
import { useMemo } from "react";

import LessonCard from "@/components/LessonCard";
import Pip from "@/components/Pip";
import SpeechBubble from "@/components/SpeechBubble";
import { useEventLog } from "@/hooks/useEventLog";
import { computeMastery } from "@/lib/engine/mastery";
import { LESSONS, PLAYABLE_LESSONS } from "@/lib/math/lessons";

// Home: Pip, the bubble, one card per playable lesson and the locked card.
// Cards wait for the stored log (`ready`), so the server-rendered page and the
// first client render match. "Start here" goes on the first lesson that is
// not mastered.
export default function Home() {
  const { ready, events } = useEventLog();

  const cards = useMemo(() => {
    const items = PLAYABLE_LESSONS.map((id) => ({
      id,
      mastery: computeMastery(id, events),
    }));
    const first = items.find((item) => !item.mastery.mastered);
    return items.map((item) => ({ ...item, startHere: item === first }));
  }, [events]);

  return (
    <main className="flex flex-1 flex-col gap-3 p-2">
      <div className="flex min-h-[72px] items-center gap-2">
        <Pip mood="wave" />
        <SpeechBubble text="Hi! I'm Pip. Can you check my math?" />
      </div>
      {ready && (
        <>
          {cards.map(({ id, mastery, startHere }) => (
            <LessonCard key={id} lesson={LESSONS[id]} mastery={mastery} startHere={startHere} />
          ))}
          <div className="flex min-h-[5.5rem] items-center gap-3 rounded-3xl border-2 border-dashed border-ink bg-surface px-4 py-2 opacity-60">
            <span className="text-[2.5rem] leading-none" aria-hidden="true">
              🔒
            </span>
            <span className="text-[1.5rem] font-extrabold leading-tight">More tricks soon</span>
          </div>
          <Link
            href="/grownups"
            className="flex min-h-16 items-center justify-center self-center px-4 text-[1.25rem] underline"
          >
            For grown-ups
          </Link>
        </>
      )}
    </main>
  );
}
