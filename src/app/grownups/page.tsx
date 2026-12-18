"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useEventLog } from "@/hooks/useEventLog";
import { ROUND_SIZE } from "@/lib/engine/planRound";
import { computeStats } from "@/lib/engine/stats";
import type { LessonStats } from "@/lib/engine/stats";

// Grown-ups: the read-aloud switch, one block per lesson with a verdict, and
// "Reset progress" with a confirm step. Everything is computed from the event
// log on each render; nothing here is stored except the setting.
// Text is 16 px or more; every tap target is at least 64 px high.

const BUTTON =
  "chunky flex min-h-16 items-center justify-center gap-2 px-4 text-[1.125rem] font-extrabold";

function ReadAloudSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const options = [
    { value: true, word: "On" },
    { value: false, word: "Off" },
  ];
  return (
    <div className="flex items-center justify-between gap-3">
      <span id="read-aloud-label" className="text-[1.125rem] font-extrabold">
        Read aloud
      </span>
      <div role="group" aria-labelledby="read-aloud-label" className="flex gap-3">
        {options.map(({ value, word }) => {
          const selected = on === value;
          return (
            <button
              key={word}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(value)}
              className={`${BUTTON} min-w-20 ${
                selected ? "chunky-ink text-surface" : "chunky-surface"
              }`}
            >
              {selected && <span aria-hidden="true">✓</span>}
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LessonBlock({ stats }: { stats: LessonStats }) {
  const { mastery } = stats;
  return (
    <section className="flex flex-col gap-2 rounded-3xl border-2 border-ink bg-surface p-3">
      <h2 className="m-0 text-[1.25rem] font-extrabold leading-tight">{stats.name}</h2>
      <p className="m-0 text-[1rem] leading-snug">
        Rounds {mastery.roundsFinished}
        {mastery.bestCredit !== null && ` · Best ${mastery.bestCredit} of ${ROUND_SIZE}`}
        {mastery.mastered && (
          <>
            {" · "}
            <span aria-hidden="true">⭐</span> Mastered
          </>
        )}
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {stats.mistakes.map((m) => (
          <li key={m.mistakeId} className="flex flex-col text-[1rem] leading-snug">
            <span className="font-bold">{m.label}</span>
            <span className="pl-4">
              shown {m.shown} · fixed {m.fixed} · missed {m.missed}
            </span>
            {m.mayShare && (
              <span className="ml-4 self-start rounded-lg border-2 border-sun-edge bg-sun px-2 font-extrabold">
                <span aria-hidden="true">⚠</span> May share this mistake
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="m-0 text-[1rem] leading-snug">
        Said &quot;Oops&quot; when Pip was right: {stats.falseAlarms} of {stats.rightShown}
      </p>
    </section>
  );
}

export default function GrownupsPage() {
  const { ready, events, settings, setReadAloud, clear } = useEventLog();
  const [confirming, setConfirming] = useState(false);
  const stats = useMemo(() => computeStats(events), [events]);

  return (
    <main className="flex flex-1 flex-col gap-4 p-2 text-[1rem]">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className={`${BUTTON} chunky-surface`}>
          <span aria-hidden="true">←</span> Back
        </Link>
        <h1 className="m-0 text-[1.5rem] font-extrabold">Grown-ups</h1>
      </header>

      {ready && (
        <>
          <ReadAloudSwitch on={settings.readAloud} onChange={setReadAloud} />

          {stats.length === 0 ? (
            <p className="m-0 text-[1.125rem]">No practice yet</p>
          ) : (
            stats.map((s) => <LessonBlock key={s.lessonId} stats={s} />)
          )}

          {confirming ? (
            <div className="flex flex-col gap-3 rounded-3xl border-2 border-ink bg-surface p-3">
              <p className="m-0 text-[1.125rem] font-extrabold">Erase all progress on this device?</p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    clear();
                    setConfirming(false);
                  }}
                  className={`${BUTTON} chunky-oops flex-1 text-ink`}
                >
                  Erase
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className={`${BUTTON} chunky-surface flex-1`}
                >
                  Keep
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={`${BUTTON} chunky-surface self-start`}
            >
              Reset progress
            </button>
          )}
        </>
      )}
    </main>
  );
}
