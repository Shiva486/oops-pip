import { deriveItems, finishedRoundIds } from "@/lib/engine/derive";
import type { ItemRecord } from "@/lib/engine/derive";
import type { GameEvent } from "@/lib/engine/events";
import { LESSONS } from "@/lib/math/lessons";
import type { LessonId, LessonMistakeId } from "@/lib/math/types";

export const MASTERY_CREDIT = 8;
export const MASTERY_CATCHES = 2;

export interface RoundSummary {
  roundId: string;
  credit: number;                                    // 0–10
  catches: Partial<Record<LessonMistakeId, number>>;  // credited catches
  mastered: boolean;
}

export interface MasteryState {
  mastered: boolean;          // true if any finished round was mastered
  bestCredit: number | null;  // null if no round is finished
  roundsFinished: number;
}

// One round, from its item records (03, section 3.5). The `stuck` item counts
// toward the credit but not toward the catches of a lesson mistake.
export function summarizeRound(
  lessonId: LessonId,
  records: readonly ItemRecord[],
): RoundSummary {
  const mistakeIds = LESSONS[lessonId].mistakeIds;
  const catches: Partial<Record<LessonMistakeId, number>> = {};
  for (const id of mistakeIds) catches[id] = 0;

  let credit = 0;
  for (const record of records) {
    credit += record.credit;
    if (record.outcome !== "catch" || record.credit !== 1) continue;
    const id = mistakeIds.find((m) => m === record.mistakeId);
    if (id !== undefined) catches[id] = (catches[id] ?? 0) + 1;
  }

  const mastered =
    credit >= MASTERY_CREDIT &&
    mistakeIds.every((id) => (catches[id] ?? 0) >= MASTERY_CATCHES);

  return { roundId: records[0]?.roundId ?? "", credit, catches, mastered };
}

// Only finished rounds count. Mastery is kept once earned.
export function computeMastery(
  lessonId: LessonId,
  events: readonly GameEvent[],
): MasteryState {
  const finished = finishedRoundIds(events);
  const byRound = new Map<string, ItemRecord[]>();
  for (const record of deriveItems(events)) {
    if (record.problem.lessonId !== lessonId) continue;
    if (!finished.has(record.roundId)) continue;
    const list = byRound.get(record.roundId) ?? [];
    list.push(record);
    byRound.set(record.roundId, list);
  }

  let mastered = false;
  let bestCredit: number | null = null;
  for (const records of byRound.values()) {
    const summary = summarizeRound(lessonId, records);
    mastered = mastered || summary.mastered;
    bestCredit = bestCredit === null ? summary.credit : Math.max(bestCredit, summary.credit);
  }
  return { mastered, bestCredit, roundsFinished: byRound.size };
}
