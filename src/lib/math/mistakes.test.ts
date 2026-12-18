import { describe, expect, it } from "vitest";
import { LESSON_ORDER, LESSONS } from "./lessons";
import { applyMistake } from "./mistakes";
import { usableProblems } from "./problems";

describe("mistakes", () => {
  it("countStart and countExtra on L1 6,3 give 8 and 10", () => {
    const p = { lessonId: "L1", a: 6, b: 3 } as const;
    expect(applyMistake("countStart", p)).toBe(8);
    expect(applyMistake("countExtra", p)).toBe(10);
  });

  it("forgotLeftover and addedWhole on L2 8,6 give 10 and 16", () => {
    const p = { lessonId: "L2", a: 8, b: 6 } as const;
    expect(applyMistake("forgotLeftover", p)).toBe(10);
    expect(applyMistake("addedWhole", p)).toBe(16);
  });

  it("smallerFromBigger and stoppedAtTen on L3 13,4 give 11 and 10", () => {
    const p = { lessonId: "L3", a: 13, b: 4 } as const;
    expect(applyMistake("smallerFromBigger", p)).toBe(11);
    expect(applyMistake("stoppedAtTen", p)).toBe(10);
  });

  it("stuck on L1 6,3, L2 7,5 and L3 13,4 gives 63, 75 and 134", () => {
    expect(applyMistake("stuck", { lessonId: "L1", a: 6, b: 3 })).toBe(63);
    expect(applyMistake("stuck", { lessonId: "L2", a: 7, b: 5 })).toBe(75);
    expect(applyMistake("stuck", { lessonId: "L3", a: 13, b: 4 })).toBe(134);
  });

  it("applyMistake forgotLeftover on L1 6,3 throws", () => {
    expect(() => applyMistake("forgotLeftover", { lessonId: "L1", a: 6, b: 3 })).toThrow();
  });

  it("the largest answer any mistake gives on a usable problem is 189", () => {
    let largest = 0;
    for (const lessonId of LESSON_ORDER) {
      for (const p of usableProblems(lessonId)) {
        for (const id of [...LESSONS[lessonId].mistakeIds, "stuck" as const]) {
          largest = Math.max(largest, applyMistake(id, p));
        }
      }
    }
    expect(largest).toBe(189);
  });
});
