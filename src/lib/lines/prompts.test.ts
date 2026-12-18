import { describe, expect, it } from "vitest";

import type { LineContext } from "@/lib/lines/keys";
import { buildLineRequest, buildLineUserPrompt } from "@/lib/lines/prompts";
import { LESSON_ORDER, LESSONS } from "@/lib/math/lessons";
import { mistakeDetail } from "@/lib/math/mistakes";
import { usableProblems } from "@/lib/math/problems";

const A: LineContext = {
  kind: "oops",
  problem: { lessonId: "L2", a: 8, b: 6 },
  mistakeId: "forgotLeftover",
};
const B: LineContext = {
  kind: "aha",
  problem: { lessonId: "L2", a: 8, b: 6 },
  mistakeId: null,
};

describe("prompts", () => {
  it("the oops prompt has the problem, Pip's answer and the numbers, but not the right answer", () => {
    const prompt = buildLineUserPrompt(A);
    expect(prompt).toContain("8 + 6");
    expect(prompt).toContain("Pip answered 10");
    expect(prompt).toContain("1, 2, 4, 6, 8, 10");
    expect(prompt).not.toContain("14");
  });

  it("the aha prompt has the right answer and the steps", () => {
    const prompt = buildLineUserPrompt(B);
    expect(prompt).toContain("The right answer is 14");
    expect(prompt).toContain("8 and 2 make 10, then 4 more makes 14");
  });

  it("buildLineRequest has the model, the limits and no temperature", () => {
    const body = buildLineRequest(A, "m");
    expect(body.model).toBe("m");
    expect(body.max_tokens).toBe(60);
    expect(body.reasoning.effort).toBe("none");
    expect(body.provider.require_parameters).toBe(true);
    expect("temperature" in body).toBe(false);
  });

  it("mistakeDetail has no NaN, undefined or minus sign for every usable problem", () => {
    for (const lessonId of LESSON_ORDER) {
      for (const problem of usableProblems(lessonId)) {
        for (const mistakeId of LESSONS[lessonId].mistakeIds) {
          const detail = mistakeDetail(mistakeId, problem);
          expect(detail).not.toContain("NaN");
          expect(detail).not.toContain("undefined");
          expect(detail).not.toContain("-");
        }
      }
    }
  });
});
