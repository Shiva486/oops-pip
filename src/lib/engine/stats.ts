import { deriveItems } from "@/lib/engine/derive";
import type { GameEvent } from "@/lib/engine/events";
import { computeMastery } from "@/lib/engine/mastery";
import type { MasteryState } from "@/lib/engine/mastery";
import { missWindow } from "@/lib/engine/weights";
import { LESSONS, LESSON_ORDER } from "@/lib/math/lessons";
import { MISTAKES } from "@/lib/math/mistakes";
import type { LessonId, LessonMistakeId } from "@/lib/math/types";

// A mistake is flagged "May share this mistake" when its miss window holds
// at least this many misses (03, section 3.6).
export const MAY_SHARE_MISSES = 2;

export interface MistakeStats {
  mistakeId: LessonMistakeId;
  label: string;
  shown: number;      // items with this mistake and a verdict
  fixed: number;      // credited catches
  missed: number;     // misses
  mayShare: boolean;  // 2 or more misses in missWindow
}

export interface LessonStats {
  lessonId: LessonId;
  name: string;
  mastery: MasteryState;
  mistakes: MistakeStats[];   // one per lesson mistake, in the lesson's order
  rightShown: number;   // items where Pip was right, with a verdict
  falseAlarms: number;
}

// One entry per lesson with at least one verdict, in LESSON_ORDER.
// Counts cover all rounds, finished or not. Mastery counts finished rounds only.
export function computeStats(events: readonly GameEvent[]): LessonStats[] {
  const judged = deriveItems(events).filter((r) => r.verdict !== null);

  return LESSON_ORDER.flatMap((lessonId) => {
    const records = judged.filter((r) => r.problem.lessonId === lessonId);
    if (records.length === 0) return [];

    const mistakes = LESSONS[lessonId].mistakeIds.map((mistakeId): MistakeStats => {
      const mine = records.filter((r) => r.mistakeId === mistakeId);
      const windowMisses = missWindow(mistakeId, events)
        .filter((r) => r.outcome === "miss").length;
      return {
        mistakeId,
        label: MISTAKES[mistakeId].label,
        shown: mine.length,
        fixed: mine.filter((r) => r.outcome === "catch" && r.credit === 1).length,
        missed: mine.filter((r) => r.outcome === "miss").length,
        mayShare: windowMisses >= MAY_SHARE_MISSES,
      };
    });

    const right = records.filter((r) => r.mistakeId === null);
    return [{
      lessonId,
      name: LESSONS[lessonId].name,
      mastery: computeMastery(lessonId, events),
      mistakes,
      rightShown: right.length,
      falseAlarms: right.filter((r) => r.outcome === "falseAlarm").length,
    }];
  });
}
