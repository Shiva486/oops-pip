import { deriveItems } from "@/lib/engine/derive";
import type { ItemRecord } from "@/lib/engine/derive";
import type { GameEvent } from "@/lib/engine/events";
import type { LessonMistakeId } from "@/lib/math/types";

export const WINDOW_SIZE = 6;
export const MAX_BOOST = 3;

// The 6 most recent records with this mistake and a non-null verdict,
// across all rounds, finished or not (03, section 3.6).
export function missWindow(
  mistakeId: LessonMistakeId,
  events: readonly GameEvent[],
): ItemRecord[] {
  return deriveItems(events)
    .filter((r) => r.mistakeId === mistakeId && r.verdict !== null)
    .slice(-WINDOW_SIZE);
}

// 1 + min(3, misses in missWindow). Result is 1, 2, 3 or 4.
export function mistakeWeight(
  mistakeId: LessonMistakeId,
  events: readonly GameEvent[],
): number {
  const misses = missWindow(mistakeId, events).filter((r) => r.outcome === "miss").length;
  return 1 + Math.min(MAX_BOOST, misses);
}
