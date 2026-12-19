import { describe, expect, it } from "vitest";

import { planRound } from "@/lib/engine/planRound";
import type { GameEvent } from "@/lib/engine/events";
import packFile from "@/data/lines.json";
import { AHA_FALLBACK, OOPS_FALLBACK, STUCK_LINE } from "@/lib/lines/fallbacks";
import {
  ANSWER_VARIANTS,
  FALSE_ALARM_LINE,
  MISS_LINE,
  NOT_YET_LINE,
  TOGETHER_LINE,
  answerLine,
  startsWithReaction,
  withReaction,
} from "@/lib/lines/fixed";
import type { LineContext } from "@/lib/lines/keys";
import { BANNED_WORDS, validateLine } from "@/lib/lines/validate";
import { LESSONS, PLAYABLE_LESSONS } from "@/lib/math/lessons";
import { createRng } from "@/lib/math/rng";

// 02, section 2.4 (and validate.ts): at most 12 words and 80 characters.
const words = (s: string) => s.trim().split(/\s+/).length;
const bannedIn = (s: string) => BANNED_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(s));

const FIXED = [
  MISS_LINE, NOT_YET_LINE, TOGETHER_LINE, FALSE_ALARM_LINE, STUCK_LINE,
  ...Object.values(OOPS_FALLBACK), ...Object.values(AHA_FALLBACK),
  ...Array.from({ length: ANSWER_VARIANTS }, (_, i) => answerLine(i, 199)),
];

describe("fixed lines", () => {
  it("keep every line within 12 words and 80 characters, with no banned word", () => {
    for (const line of FIXED) {
      expect(words(line), line).toBeLessThanOrEqual(12);
      expect(line.length, line).toBeLessThanOrEqual(80);
      expect(bannedIn(line), line).toEqual([]);
    }
  });

  it("commit to an answer in every wording: the number, and no question mark", () => {
    for (let i = 0; i < ANSWER_VARIANTS; i++) {
      const line = answerLine(i, 14);
      expect(line, line).toContain("14");
      expect(line, line).not.toContain("?");
    }
  });

  it("rotate the oops endings Good catch!, Thanks, teacher! and Silly me!", () => {
    const endings = [STUCK_LINE, ...Object.values(OOPS_FALLBACK)].map((l) =>
      ["Good catch!", "Thanks, teacher!", "Silly me!"].find((e) => l.endsWith(e)),
    );
    expect(endings.every((e) => e !== undefined)).toBe(true);
    expect(new Set(endings).size).toBe(3);
  });
});

describe("answerLine", () => {
  it("picks the wording by item position only, never by whether Pip is right", () => {
    // Hundreds of planned items, right and wrong, in every playable lesson.
    // For the same position and the same shown answer the wording is the same,
    // whether Pip is right or not; only the number changes.
    const veteran: GameEvent[] = [
      { type: "verdict", t: 1, roundId: "r0", index: 0, verdict: "yes", ms: 1 },
    ];
    const seen = new Map<string, { right: boolean; text: string }[]>();
    for (const lessonId of PLAYABLE_LESSONS) {
      for (let seed = 1; seed <= 50; seed++) {
        for (const item of planRound(lessonId, veteran, createRng(seed))) {
          const text = answerLine(item.index, item.shownAnswer).replace(String(item.shownAnswer), "{n}");
          const key = String(item.index);
          seen.set(key, [...(seen.get(key) ?? []), { right: item.mistakeId === null, text }]);
        }
      }
    }
    for (const [index, items] of seen) {
      expect(items.some((x) => x.right) && items.some((x) => !x.right), `index ${index}`).toBe(true);
      expect(new Set(items.map((x) => x.text)).size, `index ${index}`).toBe(1);
    }
    // And the function has no input that could carry rightness.
    expect(answerLine.length).toBe(2);
  });
});

describe("withReaction", () => {
  const aha: LineContext = { kind: "aha", problem: { lessonId: "L2", a: 8, b: 6 }, mistakeId: null };
  const oops: LineContext = { kind: "oops", problem: { lessonId: "L2", a: 8, b: 6 }, mistakeId: "forgotLeftover" };

  it("adds Aha! or Oops! only when the line has no reaction word", () => {
    expect(withReaction("8 and 2 make 10. Then 4 more is 14!", aha)).toBe("Aha! 8 and 2 make 10. Then 4 more is 14!");
    expect(withReaction("I see! 8 and 2 make 10.", aha)).toBe("I see! 8 and 2 make 10.");
    expect(withReaction("I made 10 and forgot the rest.", oops)).toBe("Oops! I made 10 and forgot the rest.");
    expect(withReaction("Oops! I made 10.", oops)).toBe("Oops! I made 10.");
  });

  it("keeps the line unchanged when the prefix would break the 12-word limit", () => {
    const twelve = "I take 8 and 2 to make 10, then 4 is 14";
    expect(words(twelve)).toBe(12);
    expect(withReaction(twelve, aha)).toBe(twelve);
  });

  it("gives a line that passes every validator for each line in the pack", () => {
    const pack = packFile.lines as Record<string, string>;
    let wrapped = 0;
    for (const [key, text] of Object.entries(pack)) {
      const [kind, lessonId, mistake, a, b] = key.split("|");
      const ctx = {
        kind,
        problem: { lessonId, a: Number(a), b: Number(b) },
        mistakeId: mistake === "-" ? null : mistake,
      } as LineContext;
      expect(LESSONS[ctx.problem.lessonId], key).toBeDefined();
      const shown = withReaction(text, ctx);
      expect(validateLine(shown, ctx).ok, `${key}: ${shown}`).toBe(true);
      expect(startsWithReaction(shown) || shown === text, key).toBe(true);
      if (shown !== text) wrapped += 1;
    }
    expect(wrapped).toBeGreaterThan(0);
  });
});
