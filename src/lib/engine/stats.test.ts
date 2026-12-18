import { describe, expect, it } from "vitest";
import type { GameEvent } from "./events";
import { computeStats } from "./stats";
import type { LessonMistakeId, Problem } from "@/lib/math/types";

// L2 8+6: correct 14, forgotLeftover shows 10, addedWhole shows 16.
// L3 13−4: correct 9, smallerFromBigger shows 11, stoppedAtTen shows 10.
const L2: Problem = { lessonId: "L2", a: 8, b: 6 };
const L3: Problem = { lessonId: "L3", a: 13, b: 4 };
const CORRECT = { L1: 0, L2: 14, L3: 9 } as const;
const SHOWN: Partial<Record<LessonMistakeId, number>> = {
  forgotLeftover: 10, addedWhole: 16, smallerFromBigger: 11, stoppedAtTen: 10,
};

type Spec =
  | { kind: "accept" }
  | { kind: "falseAlarm" }
  | { kind: "catch"; mistakeId: LessonMistakeId }
  | { kind: "miss"; mistakeId: LessonMistakeId };

const accept: Spec = { kind: "accept" };
const falseAlarm: Spec = { kind: "falseAlarm" };
const caught = (mistakeId: LessonMistakeId): Spec => ({ kind: "catch", mistakeId });
const missed = (mistakeId: LessonMistakeId): Spec => ({ kind: "miss", mistakeId });
const times = (n: number, spec: Spec): Spec[] => Array.from({ length: n }, () => spec);

// One round of events for one problem. Every catch is fixed on the first try.
function round(roundId: string, problem: Problem, specs: Spec[]): GameEvent[] {
  const correct = CORRECT[problem.lessonId];
  const events: GameEvent[] = [
    { type: "round_started", t: 1, roundId, lessonId: problem.lessonId, seed: 1, tutorial: false },
  ];
  specs.forEach((spec, index) => {
    const mistakeId = spec.kind === "catch" || spec.kind === "miss" ? spec.mistakeId : null;
    events.push({
      type: "item_shown", t: 2, roundId, index, problem, mistakeId,
      shownAnswer: mistakeId === null ? correct : (SHOWN[mistakeId] ?? 0),
    });
    const tap = spec.kind === "accept" || spec.kind === "miss" ? "yes" : "oops";
    events.push({ type: "verdict", t: 3, roundId, index, verdict: tap, ms: 800 });
    if (mistakeId !== null) {
      events.push({ type: "fix_try", t: 4, roundId, index, value: correct });
    }
    events.push({ type: "item_done", t: 5, roundId, index });
  });
  return events;
}

describe("computeStats", () => {
  it("an empty log gives []", () => {
    expect(computeStats([])).toEqual([]);
  });

  it("L2: forgotLeftover shown 3 times, 1 credited catch and 2 misses: flagged", () => {
    const [l2] = computeStats(round("r1", L2, [
      caught("forgotLeftover"),
      ...times(2, missed("forgotLeftover")),
    ]));
    const m = l2.mistakes.find((s) => s.mistakeId === "forgotLeftover");
    expect(m).toMatchObject({ shown: 3, fixed: 1, missed: 2, mayShare: true });
  });

  it("the same log with 1 miss instead of 2: not flagged", () => {
    const [l2] = computeStats(round("r1", L2, [
      caught("forgotLeftover"),
      missed("forgotLeftover"),
    ]));
    const m = l2.mistakes.find((s) => s.mistakeId === "forgotLeftover");
    expect(m?.mayShare).toBe(false);
  });

  it("L2: Pip right 4 times, 1 false alarm among them", () => {
    const [l2] = computeStats(round("r1", L2, [...times(3, accept), falseAlarm]));
    expect(l2.rightShown).toBe(4);
    expect(l2.falseAlarms).toBe(1);
  });

  it("L3 events first, then L2 events: the result is L2, then L3", () => {
    const stats = computeStats([
      ...round("r1", L3, [accept, caught("stoppedAtTen")]),
      ...round("r2", L2, [accept, caught("addedWhole")]),
    ]);
    expect(stats.map((s) => s.lessonId)).toEqual(["L2", "L3"]);
  });
});
