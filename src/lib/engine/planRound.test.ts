import { describe, expect, it } from "vitest";
import type { GameEvent } from "./events";
import { ROUND_SIZE, planRound } from "./planRound";
import { LESSONS, LESSON_ORDER } from "@/lib/math/lessons";
import { applyMistake } from "@/lib/math/mistakes";
import { correctAnswer } from "@/lib/math/problems";
import { createRng } from "@/lib/math/rng";
import type { LessonId, LessonMistakeId } from "@/lib/math/types";

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

// One item with a verdict, so the log is no longer a tutorial log.
function verdictItem(
  lessonId: LessonId,
  mistakeId: LessonMistakeId | null,
  tap: "yes" | "oops",
  n: number,
): GameEvent[] {
  const roundId = `h${n}`;
  return [
    {
      type: "item_shown", t: n, roundId, index: 0,
      problem: { lessonId, a: 8, b: 6 }, mistakeId, shownAnswer: 10,
    },
    { type: "verdict", t: n, roundId, index: 0, verdict: tap, ms: 500 },
  ];
}

// A log with one verdict and no miss (a right Pip accepted).
function oneVerdictLog(lessonId: LessonId): GameEvent[] {
  return verdictItem(lessonId, null, "yes", 1);
}

// A log with `n` misses on one mistake.
function missLog(lessonId: LessonId, mistakeId: LessonMistakeId, n: number): GameEvent[] {
  return Array.from({ length: n }, (_, i) => verdictItem(lessonId, mistakeId, "yes", i + 1)).flat();
}

function wrongCount(plan: ReturnType<typeof planRound>): number {
  return plan.filter((item) => item.mistakeId !== null).length;
}

function countOf(plan: ReturnType<typeof planRound>, id: LessonMistakeId): number {
  return plan.filter((item) => item.mistakeId === id).length;
}

describe("planRound", () => {
  it("always gives 10 items, indexed 0-9, with no problem twice", () => {
    for (const lessonId of LESSON_ORDER) {
      for (const seed of SEEDS) {
        const plan = planRound(lessonId, [], createRng(seed));
        expect(plan).toHaveLength(ROUND_SIZE);
        expect(plan.map((i) => i.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
        const keys = plan.map((i) => `${i.problem.a}-${i.problem.b}`);
        expect(new Set(keys).size).toBe(ROUND_SIZE);
      }
    }
  });

  it("shows applyMistake when a mistake is set, otherwise the correct answer", () => {
    for (const lessonId of LESSON_ORDER) {
      for (const seed of SEEDS) {
        for (const item of planRound(lessonId, [], createRng(seed))) {
          const expected =
            item.mistakeId === null
              ? correctAnswer(item.problem)
              : applyMistake(item.mistakeId, item.problem);
          expect(item.shownAnswer).toBe(expected);
          expect(item.correctAnswer).toBe(correctAnswer(item.problem));
        }
      }
    }
  });

  it("never has more than 3 items in a row with the same truth", () => {
    for (const lessonId of LESSON_ORDER) {
      for (const seed of SEEDS) {
        const plan = planRound(lessonId, [], createRng(seed));
        let run = 1;
        for (let i = 1; i < plan.length; i++) {
          const same = (plan[i].mistakeId === null) === (plan[i - 1].mistakeId === null);
          run = same ? run + 1 : 1;
          expect(run).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it("empty log: item 0 is stuck, 1+2N to max(6, 1+2N) wrong items, each mistake twice", () => {
    for (const lessonId of LESSON_ORDER) {
      const mistakeIds = LESSONS[lessonId].mistakeIds;
      const n = mistakeIds.length;
      for (const seed of SEEDS) {
        const plan = planRound(lessonId, [], createRng(seed));
        expect(plan[0].mistakeId).toBe("stuck");
        expect(wrongCount(plan)).toBeGreaterThanOrEqual(1 + 2 * n);
        expect(wrongCount(plan)).toBeLessThanOrEqual(Math.max(6, 1 + 2 * n));
        for (const id of mistakeIds) expect(countOf(plan, id)).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("one verdict and no miss: no stuck, 2N to max(6, 2N) wrong items, each mistake twice", () => {
    for (const lessonId of LESSON_ORDER) {
      const mistakeIds = LESSONS[lessonId].mistakeIds;
      const n = mistakeIds.length;
      for (const seed of SEEDS) {
        const plan = planRound(lessonId, oneVerdictLog(lessonId), createRng(seed));
        expect(plan.some((i) => i.mistakeId === "stuck")).toBe(false);
        expect(wrongCount(plan)).toBeGreaterThanOrEqual(2 * n);
        expect(wrongCount(plan)).toBeLessThanOrEqual(Math.max(6, 2 * n));
        for (const id of mistakeIds) expect(countOf(plan, id)).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("one miss on a mistake: exactly max(6, 2N) wrong items", () => {
    for (const lessonId of LESSON_ORDER) {
      const mistakeIds = LESSONS[lessonId].mistakeIds;
      const n = mistakeIds.length;
      const log = missLog(lessonId, mistakeIds[0], 1);
      for (const seed of SEEDS) {
        const plan = planRound(lessonId, log, createRng(seed));
        expect(wrongCount(plan)).toBe(Math.max(6, 2 * n));
      }
    }
  });

  it("gives deeply equal plans for the same seed and the same log", () => {
    const log = missLog("L2", "forgotLeftover", 2);
    expect(planRound("L2", log, createRng(42))).toEqual(planRound("L2", log, createRng(42)));
    expect(planRound("L2", [], createRng(42))).toEqual(planRound("L2", [], createRng(42)));
  });

  it("3 misses on one mistake: mean count of it per round is 3.5-3.7 (L2, seeds 1-2000)", () => {
    const log = missLog("L2", "forgotLeftover", 3);
    const seeds = 2000;
    let total = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      total += countOf(planRound("L2", log, createRng(seed)), "forgotLeftover");
    }
    const mean = total / seeds;
    expect(mean).toBeGreaterThanOrEqual(3.5);
    expect(mean).toBeLessThanOrEqual(3.7);
  });

  it("every lesson has 2 or 3 different mistakeIds", () => {
    for (const lessonId of LESSON_ORDER) {
      const ids = LESSONS[lessonId].mistakeIds;
      expect(ids.length).toBeGreaterThanOrEqual(2);
      expect(ids.length).toBeLessThanOrEqual(3);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
