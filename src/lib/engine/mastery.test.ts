import { describe, expect, it } from "vitest";
import { deriveItems } from "./derive";
import type { GameEvent } from "./events";
import { computeMastery, summarizeRound } from "./mastery";
import type { LessonMistakeId, MistakeId } from "@/lib/math/types";

// Every log is lesson L2, 8+6 (correct 14; forgotLeftover shows 10,
// addedWhole shows 16, stuck shows 86).
const P = { lessonId: "L2", a: 8, b: 6 } as const;
const SHOWN: Record<MistakeId, number> = {
  forgotLeftover: 10, addedWhole: 16, stuck: 86,
  countStart: 0, countExtra: 0, smallerFromBigger: 0, stoppedAtTen: 0,
};

type Spec =
  | { kind: "accept" }
  | { kind: "falseAlarm" }
  | { kind: "catch"; mistakeId: MistakeId; fixed: boolean }
  | { kind: "miss"; mistakeId: LessonMistakeId };

const accept: Spec = { kind: "accept" };
const caught = (mistakeId: MistakeId): Spec => ({ kind: "catch", mistakeId, fixed: true });
const missed = (mistakeId: LessonMistakeId): Spec => ({ kind: "miss", mistakeId });
const times = (n: number, spec: Spec): Spec[] => Array.from({ length: n }, () => spec);

// One round of events. `finished` adds round_done.
function round(roundId: string, specs: Spec[], finished = true): GameEvent[] {
  const events: GameEvent[] = [
    { type: "round_started", t: 1, roundId, lessonId: "L2", seed: 1, tutorial: false },
  ];
  specs.forEach((spec, index) => {
    const mistakeId = spec.kind === "catch" || spec.kind === "miss" ? spec.mistakeId : null;
    events.push({
      type: "item_shown", t: 2, roundId, index, problem: P, mistakeId,
      shownAnswer: mistakeId === null ? 14 : SHOWN[mistakeId],
    });
    const tap = spec.kind === "accept" || spec.kind === "miss" ? "yes" : "oops";
    events.push({ type: "verdict", t: 3, roundId, index, verdict: tap, ms: 800 });
    if (spec.kind === "catch" || spec.kind === "miss") {
      events.push({
        type: "fix_try", t: 4, roundId, index,
        value: spec.kind === "catch" && !spec.fixed ? 12 : 14,
      });
    }
    events.push({ type: "item_done", t: 5, roundId, index });
  });
  if (finished) events.push({ type: "round_done", t: 6, roundId });
  return events;
}

// Credit 8: 4 accepts and 2 + 2 credited catches, plus 2 misses.
const CASE_1: Spec[] = [
  ...times(4, accept),
  ...times(2, caught("forgotLeftover")),
  ...times(2, caught("addedWhole")),
  ...times(2, missed("forgotLeftover")),
];

describe("computeMastery", () => {
  it("a finished round of 4 accepts, 2 + 2 credited catches and 2 misses: credit 8, mastered", () => {
    const events = round("r1", CASE_1);
    const summary = summarizeRound("L2", deriveItems(events));
    expect(summary.credit).toBe(8);
    expect(summary.mastered).toBe(true);
    expect(computeMastery("L2", events).mastered).toBe(true);
  });

  it("5 accepts and 3 + 1 credited catches: credit 9, not mastered", () => {
    const events = round("r1", [
      ...times(5, accept),
      ...times(3, caught("forgotLeftover")),
      caught("addedWhole"),
      missed("addedWhole"),
    ]);
    const summary = summarizeRound("L2", deriveItems(events));
    expect(summary.credit).toBe(9);
    expect(summary.mastered).toBe(false);
    expect(computeMastery("L2", events).mastered).toBe(false);
  });

  it("credit 7 with 2 + 2 credited catches: not mastered", () => {
    const events = round("r1", [
      ...times(3, accept),
      ...times(2, caught("forgotLeftover")),
      ...times(2, caught("addedWhole")),
      ...times(3, missed("forgotLeftover")),
    ]);
    const summary = summarizeRound("L2", deriveItems(events));
    expect(summary.credit).toBe(7);
    expect(summary.catches).toEqual({ forgotLeftover: 2, addedWhole: 2 });
    expect(summary.mastered).toBe(false);
  });

  it("tutorial round: stuck counts toward credit 8 but not toward the catches", () => {
    const events = round("r1", [
      caught("stuck"),
      ...times(4, accept),
      ...times(2, caught("forgotLeftover")),
      caught("addedWhole"),
      ...times(2, missed("addedWhole")),
    ]);
    const summary = summarizeRound("L2", deriveItems(events));
    expect(summary.credit).toBe(8);
    expect(summary.catches).toEqual({ forgotLeftover: 2, addedWhole: 1 });
    expect(summary.mastered).toBe(false);
  });

  it("the round of case 1 without round_done: 0 rounds finished, no best credit", () => {
    const state = computeMastery("L2", round("r1", CASE_1, false));
    expect(state.roundsFinished).toBe(0);
    expect(state.bestCredit).toBeNull();
    expect(state.mastered).toBe(false);
  });

  it("case 1, then a finished round of credit 3: mastered, best 8, 2 rounds", () => {
    const state = computeMastery("L2", [
      ...round("r1", CASE_1),
      ...round("r2", [...times(3, accept), ...times(7, missed("forgotLeftover"))]),
    ]);
    expect(state.mastered).toBe(true);
    expect(state.bestCredit).toBe(8);
    expect(state.roundsFinished).toBe(2);
  });
});
