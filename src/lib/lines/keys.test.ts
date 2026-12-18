import { describe, expect, it } from "vitest";

import { isValidContext, lineKey } from "@/lib/lines/keys";
import type { LineContext } from "@/lib/lines/keys";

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

describe("lineKey", () => {
  it("joins five parts with | for an oops line and an aha line", () => {
    expect(lineKey(A)).toBe("oops|L2|forgotLeftover|8|6");
    expect(lineKey(B)).toBe("aha|L2|-|8|6");
  });
});

describe("isValidContext", () => {
  it("rejects a mistake from another lesson", () => {
    expect(isValidContext({ ...A, mistakeId: "countStart" })).toBe(false);
  });

  it("rejects a problem outside the lesson", () => {
    expect(
      isValidContext({ ...A, problem: { lessonId: "L2", a: 2, b: 2 } }),
    ).toBe(false);
  });

  it("rejects an oops line with no mistake and an aha line with a mistake", () => {
    expect(isValidContext({ ...A, mistakeId: null })).toBe(false);
    expect(isValidContext({ ...B, mistakeId: "forgotLeftover" })).toBe(false);
  });

  it("accepts oops for L3 13,4 with smallerFromBigger", () => {
    expect(
      isValidContext({
        kind: "oops",
        problem: { lessonId: "L3", a: 13, b: 4 },
        mistakeId: "smallerFromBigger",
      }),
    ).toBe(true);
  });
});
