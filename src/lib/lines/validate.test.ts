import { describe, expect, it } from "vitest";

import { AHA_FALLBACK, OOPS_FALLBACK } from "@/lib/lines/fallbacks";
import type { LineContext } from "@/lib/lines/keys";
import { allowedNumbers, parseLineReply, validateLine } from "@/lib/lines/validate";
import { LESSON_ORDER, LESSONS } from "@/lib/math/lessons";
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

describe("allowedNumbers", () => {
  it("oops, L2 8+6 forgotLeftover: 1, 2, 4, 6, 8, 10", () => {
    expect(allowedNumbers(A)).toEqual([1, 2, 4, 6, 8, 10]);
  });

  it("aha, L2 8+6: 1, 2, 4, 6, 8, 10, 14", () => {
    expect(allowedNumbers(B)).toEqual([1, 2, 4, 6, 8, 10, 14]);
  });
});

describe("validateLine", () => {
  it("accepts a line that uses allowed numbers", () => {
    expect(validateLine("Oops! I made 10 and forgot the rest!", A).ok).toBe(true);
  });

  it("rejects the correct answer written as a digit (numbers)", () => {
    expect(validateLine("Oops! It should be 14.", A)).toEqual({ ok: false, rule: "numbers" });
  });

  it("rejects the correct answer written as a word (numbers)", () => {
    expect(validateLine("Oops! It should be fourteen.", A)).toEqual({ ok: false, rule: "numbers" });
  });

  it("ignores the word one", () => {
    expect(validateLine("Oops! I forgot one more!", A).ok).toBe(true);
  });

  it("rejects thirty (numbers)", () => {
    expect(validateLine("Oops! I got thirty!", A)).toEqual({ ok: false, rule: "numbers" });
  });

  it("rejects a banned word (banned)", () => {
    expect(validateLine("Oops! That was a bad idea!", A)).toEqual({ ok: false, rule: "banned" });
  });

  it("matches banned words as whole words only", () => {
    expect(validateLine("Oops! I am so badly lost!", A).ok).toBe(true);
  });

  it("rejects 13 words (words)", () => {
    const line = "Oops! I made a big pile and then I did it all again";
    expect(line.split(" ")).toHaveLength(13);
    expect(validateLine(line, A)).toEqual({ ok: false, rule: "words" });
  });

  it("rejects 81 characters with 12 words or fewer (length)", () => {
    const line = `Oops! ${"a".repeat(75)}`;
    expect(line).toHaveLength(81);
    expect(validateLine(line, A)).toEqual({ ok: false, rule: "length" });
  });

  it("rejects a plus sign (characters)", () => {
    expect(validateLine("Oops! 8 + 6 is 10", A)).toEqual({ ok: false, rule: "characters" });
  });

  it("rejects an emoji (characters)", () => {
    expect(validateLine("Oops! Look 😀", A)).toEqual({ ok: false, rule: "characters" });
  });

  it("cleans up spaces and returns the cleaned text", () => {
    expect(validateLine("  Oops!   I made   10! ", A)).toEqual({ ok: true, text: "Oops! I made 10!" });
  });

  it("accepts an aha line with the steps", () => {
    expect(validateLine("8 and 2 make 10. Then 4 more makes 14!", B).ok).toBe(true);
  });

  it("rejects an aha line with a wrong number (numbers)", () => {
    expect(validateLine("8 and 6 make 15!", B)).toEqual({ ok: false, rule: "numbers" });
  });

  it("accepts every fallback line for every usable problem", () => {
    for (const lessonId of LESSON_ORDER) {
      for (const problem of usableProblems(lessonId)) {
        const aha: LineContext = { kind: "aha", problem, mistakeId: null };
        expect(validateLine(AHA_FALLBACK[lessonId], aha).ok).toBe(true);
        for (const mistakeId of LESSONS[lessonId].mistakeIds) {
          const oops: LineContext = { kind: "oops", problem, mistakeId };
          expect(validateLine(OOPS_FALLBACK[mistakeId], oops).ok).toBe(true);
        }
      }
    }
  });
});

describe("parseLineReply", () => {
  it("accepts a JSON reply", () => {
    expect(parseLineReply('{"text":"Oops! I made 10!"}', A)).toEqual({
      ok: true,
      text: "Oops! I made 10!",
    });
  });

  it("finds the JSON inside other text", () => {
    expect(parseLineReply('Here you go: {"text":"Oops! I made 10!"} Thanks', A).ok).toBe(true);
  });

  it("gives bad_shape for text that is not JSON and for JSON without text", () => {
    expect(parseLineReply("not json", A)).toEqual({ ok: false, reason: "bad_shape" });
    expect(parseLineReply('{"hint":"x"}', A)).toEqual({ ok: false, reason: "bad_shape" });
  });

  it("gives rejected for a line that fails a rule", () => {
    expect(parseLineReply('{"text":"It is 14!"}', A)).toEqual({ ok: false, reason: "rejected" });
  });
});
