import { describe, expect, it } from "vitest";
import { LESSON_ORDER, LESSONS } from "./lessons";
import { applyMistake } from "./mistakes";
import { allProblems, checkAnswer, correctAnswer, isUsable, usableProblems } from "./problems";

describe("problems", () => {
  it("correctAnswer for L1 6,3, L2 8,6 and L3 13,4 is 9, 14 and 9", () => {
    expect(correctAnswer({ lessonId: "L1", a: 6, b: 3 })).toBe(9);
    expect(correctAnswer({ lessonId: "L2", a: 8, b: 6 })).toBe(14);
    expect(correctAnswer({ lessonId: "L3", a: 13, b: 4 })).toBe(9);
  });

  it("allProblems sizes for L1, L2, L3 are 24, 18, 36", () => {
    expect(allProblems("L1")).toHaveLength(24);
    expect(allProblems("L2")).toHaveLength(18);
    expect(allProblems("L3")).toHaveLength(36);
  });

  it("usableProblems sizes for L1, L2, L3 are 24, 18, 36", () => {
    expect(usableProblems("L1")).toHaveLength(24);
    expect(usableProblems("L2")).toHaveLength(18);
    expect(usableProblems("L3")).toHaveLength(36);
  });

  it("isUsable is false for L2 5,5 because forgotLeftover gives the correct answer", () => {
    expect(isUsable({ lessonId: "L2", a: 5, b: 5 })).toBe(false);
  });

  it("every usable problem has answers that all differ and none is negative", () => {
    for (const lessonId of LESSON_ORDER) {
      for (const p of usableProblems(lessonId)) {
        const answers = [
          correctAnswer(p),
          ...LESSONS[lessonId].mistakeIds.map((id) => applyMistake(id, p)),
          applyMistake("stuck", p),
        ];
        expect(new Set(answers).size).toBe(answers.length);
        expect(answers.every((n) => n >= 0)).toBe(true);
      }
    }
  });

  it("L1 holds 6,3 and 3,6, has no a = b, and every sum is 10 or less", () => {
    const problems = allProblems("L1");
    expect(problems).toContainEqual({ lessonId: "L1", a: 6, b: 3 });
    expect(problems).toContainEqual({ lessonId: "L1", a: 3, b: 6 });
    expect(problems.every((p) => p.a !== p.b)).toBe(true);
    expect(problems.every((p) => p.a + p.b <= 10)).toBe(true);
  });

  it("L2 problems all have a ≥ b and a + b ≥ 11", () => {
    for (const p of allProblems("L2")) {
      expect(p.a).toBeGreaterThanOrEqual(p.b);
      expect(p.a + p.b).toBeGreaterThanOrEqual(11);
    }
  });

  it("L3 correct answers are all 2–9", () => {
    for (const p of allProblems("L3")) {
      const answer = correctAnswer(p);
      expect(answer).toBeGreaterThanOrEqual(2);
      expect(answer).toBeLessThanOrEqual(9);
    }
  });

  it("checkAnswer for L2 8,6 is true for 14 and false for 10", () => {
    const p = { lessonId: "L2", a: 8, b: 6 } as const;
    expect(checkAnswer(p, 14)).toBe(true);
    expect(checkAnswer(p, 10)).toBe(false);
  });
});
