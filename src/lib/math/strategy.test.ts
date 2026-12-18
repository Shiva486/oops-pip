import { describe, expect, it } from "vitest";
import { usableProblems } from "./problems";
import { strategySteps } from "./strategy";

describe("strategySteps", () => {
  it("L1 6,3 and L1 3,6 both give 6, 3, 0, [7, 8, 9]", () => {
    const expected = { first: 6, stepOne: 3, stepTwo: 0, trail: [7, 8, 9] };
    expect(strategySteps({ lessonId: "L1", a: 6, b: 3 })).toEqual(expected);
    expect(strategySteps({ lessonId: "L1", a: 3, b: 6 })).toEqual(expected);
  });

  it("L2 8,6 gives 8, 2, 4, [10]", () => {
    expect(strategySteps({ lessonId: "L2", a: 8, b: 6 })).toEqual({
      first: 8,
      stepOne: 2,
      stepTwo: 4,
      trail: [10],
    });
  });

  it("L3 13,4 gives 13, 3, 1, [10]", () => {
    expect(strategySteps({ lessonId: "L3", a: 13, b: 4 })).toEqual({
      first: 13,
      stepOne: 3,
      stepTwo: 1,
      trail: [10],
    });
  });

  it("every usable L2 and L3 problem has stepOne and stepTwo of at least 1", () => {
    for (const lessonId of ["L2", "L3"] as const) {
      for (const p of usableProblems(lessonId)) {
        const s = strategySteps(p);
        expect(s.stepOne).toBeGreaterThanOrEqual(1);
        expect(s.stepTwo).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
