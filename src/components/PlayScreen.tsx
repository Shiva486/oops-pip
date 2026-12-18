"use client";

import { useEffect, useState } from "react";

import DebugPanel from "@/components/DebugPanel";
import { planRound } from "@/lib/engine/planRound";
import { mistakeWeight } from "@/lib/engine/weights";
import type { GameEvent } from "@/lib/engine/events";
import type { PlayFlags } from "@/lib/flags";
import { LESSONS } from "@/lib/math/lessons";
import { createRng } from "@/lib/math/rng";
import type { LessonId, PlannedItem } from "@/lib/math/types";

interface Props {
  lessonId: LessonId;
  flags: PlayFlags;
}

// H3: plans one round and shows only the debug panel. The play loop is H4.
export default function PlayScreen({ lessonId, flags }: Props) {
  const [round, setRound] = useState<{ seed: number; plan: PlannedItem[] } | null>(null);
  // No stored events yet (storage is H6), so every round starts from an empty log.
  const [events] = useState<GameEvent[]>([]);

  // The seed and the plan are worked out in an effect, not during render, so the
  // server and the browser render the same page. With no ?seed=, the seed comes
  // from the clock (05b, section 5b.3).
  useEffect(() => {
    const seed = flags.seed ?? Date.now() % 1_000_000;
    setRound({ seed, plan: planRound(lessonId, events, createRng(seed)) });
  }, [lessonId, flags.seed, events]);

  const weights: Record<string, number> = {};
  for (const id of LESSONS[lessonId].mistakeIds) weights[id] = mistakeWeight(id, events);

  return (
    <main className="flex flex-1 flex-col">
      {flags.debug && round && (
        <DebugPanel
          seed={round.seed}
          plan={round.plan}
          index={0}
          weights={weights}
          lineSource={null}
        />
      )}
    </main>
  );
}
