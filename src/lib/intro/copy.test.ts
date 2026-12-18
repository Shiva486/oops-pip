import { describe, expect, it } from "vitest";

import { BANNED_WORDS } from "@/lib/lines/validate";
import { LESSON_ORDER } from "@/lib/math/lessons";
import { isUsable, usableProblems } from "@/lib/math/problems";
import {
  GO_LABEL,
  TRY_LINE,
  WELCOME_BEATS,
  trickIntroLine,
  trickProblem,
  trickStrategyLine,
} from "./copy";

// 02, section 2.4: at most 12 words and 80 characters, plain characters only.
const ALLOWED = /^[A-Za-z0-9 .,!?'-]+$/;
const words = (s: string) => s.trim().split(/\s+/).length;
const banned = (s: string) =>
  BANNED_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(s));

const allLines = [
  ...WELCOME_BEATS.map((b) => b.line),
  TRY_LINE,
  GO_LABEL,
  ...LESSON_ORDER.flatMap((id) => [trickIntroLine(id), trickStrategyLine(id)]),
];

describe("intro copy", () => {
  it("has three welcome beats, with the verdict buttons on beat 2 only", () => {
    expect(WELCOME_BEATS.map((b) => b.showVerdictButtons)).toEqual([false, true, false]);
  });

  it("keeps every line within 12 words, 80 characters and plain characters", () => {
    for (const line of allLines) {
      expect(words(line), line).toBeLessThanOrEqual(12);
      expect(line.length, line).toBeLessThanOrEqual(80);
      expect(line, line).toMatch(ALLOWED);
    }
  });

  it("uses no banned word", () => {
    for (const line of allLines) expect(banned(line), line).toEqual([]);
  });

  it("shows each lesson's trick on a usable problem", () => {
    for (const id of LESSON_ORDER) {
      const p = trickProblem(id);
      expect(isUsable(p), `${id} ${p.a},${p.b}`).toBe(true);
      expect(usableProblems(id)).toContainEqual(p);
    }
  });

  it("names the lesson in the trick intro", () => {
    expect(trickIntroLine("L2")).toBe("Here's my trick for Make ten!");
    expect(trickIntroLine("L3")).toBe("Here's my trick for Take away!");
  });
});
