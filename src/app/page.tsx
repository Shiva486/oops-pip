"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";

import LessonCard from "@/components/LessonCard";
import Pip from "@/components/Pip";
import { PipRowPlaceholder } from "@/components/PipPlaceholder";
import SpeechBubble from "@/components/SpeechBubble";
import Welcome from "@/components/Welcome";
import { useEventLog } from "@/hooks/useEventLog";
import { useSpeech } from "@/hooks/useSpeech";
import { computeMastery } from "@/lib/engine/mastery";
import { introForced } from "@/lib/flags";
import { needsWelcome } from "@/lib/intro/seen";
import { LESSONS, PLAYABLE_LESSONS } from "@/lib/math/lessons";

// ?intro=1 (P3). Read from the URL in the browser only; the server and the
// first render say false, so hydration matches.
const subscribe = () => () => {};
const getIntroForced = () =>
  introForced(Object.fromEntries(new URLSearchParams(window.location.search)));
const getServerIntroForced = () => false;

// "auto": the welcome shows on a first visit (the log is empty) or with
// ?intro=1. "replay": "How to play" was tapped. "dismissed": Let's go! or Skip
// was tapped on this visit.
type WelcomeState = "auto" | "replay" | "dismissed";

// Home: Pip, the bubble, one card per playable lesson and the locked card.
// Cards wait for the stored log (`ready`), so the server-rendered page and the
// first client render match. "Start here" goes on the first lesson that is
// not mastered.
export default function Home() {
  const { ready, events, settings } = useEventLog();
  const { speak } = useSpeech(settings.readAloud);
  const forced = useSyncExternalStore(subscribe, getIntroForced, getServerIntroForced);
  const [welcome, setWelcome] = useState<WelcomeState>("auto");
  const showWelcome =
    ready &&
    (welcome === "replay" || (welcome === "auto" && (forced || needsWelcome(events))));

  const cards = useMemo(() => {
    const items = PLAYABLE_LESSONS.map((id) => ({
      id,
      mastery: computeMastery(id, events),
    }));
    const first = items.find((item) => !item.mastery.mastered);
    return items.map((item) => ({ ...item, startHere: item === first }));
  }, [events]);

  // Before the log is read we cannot know yet whether the welcome or the cards
  // come next (P6): a still Pip in the row both screens start with.
  if (!ready) {
    return (
      <main className="flex flex-1 flex-col gap-3 p-2" aria-busy="true">
        <PipRowPlaceholder />
      </main>
    );
  }

  if (showWelcome) {
    return (
      <main className="flex flex-1 flex-col gap-3 p-2">
        <Welcome speak={speak} onDone={() => setWelcome("dismissed")} />
      </main>
    );
  }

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
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setWelcome("replay")}
              className="flex min-h-16 items-center justify-center px-4 text-[1.25rem] underline"
            >
              How to play
            </button>
            <Link
              href="/grownups"
              className="flex min-h-16 items-center justify-center px-4 text-[1.25rem] underline"
            >
              For grown-ups
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
