import { describe, expect, it } from "vitest";
import type { GameEvent } from "./events";
import { mistakeWeight } from "./weights";
import type { LessonMistakeId } from "@/lib/math/types";

// All logs are lesson L2, 8+6 (forgotLeftover shows 10, addedWhole shows 16).
let counter = 0;

// One item of a given mistake, with or without a verdict.
function item(
  mistakeId: LessonMistakeId,
  tap: "yes" | "oops" | null,
): GameEvent[] {
  counter += 1;
  const roundId = `r${counter}`;
  const events: GameEvent[] = [
    {
      type: "item_shown", t: counter, roundId, index: 0,
      problem: { lessonId: "L2", a: 8, b: 6 }, mistakeId, shownAnswer: 10,
    },
  ];
  if (tap !== null) {
    events.push({ type: "verdict", t: counter, roundId, index: 0, verdict: tap, ms: 500 });
  }
  return events;
}

function misses(n: number, mistakeId: LessonMistakeId = "forgotLeftover"): GameEvent[] {
  return Array.from({ length: n }, () => item(mistakeId, "yes")).flat();
}

describe("mistakeWeight", () => {
  it("is 1 for an empty log", () => {
    expect(mistakeWeight("forgotLeftover", [])).toBe(1);
  });

  it("is 2, 3, 4 and 4 for 1, 2, 3 and 5 misses", () => {
    expect(mistakeWeight("forgotLeftover", misses(1))).toBe(2);
    expect(mistakeWeight("forgotLeftover", misses(2))).toBe(3);
    expect(mistakeWeight("forgotLeftover", misses(3))).toBe(4);
    expect(mistakeWeight("forgotLeftover", misses(5))).toBe(4);
  });

  it("is 1 after 1 miss followed by 6 catches of the same mistake", () => {
    const catches = Array.from({ length: 6 }, () => item("forgotLeftover", "oops")).flat();
    expect(mistakeWeight("forgotLeftover", [...misses(1), ...catches])).toBe(1);
  });

  it("is 1 when 3 misses are on the lesson's other mistake", () => {
    expect(mistakeWeight("forgotLeftover", misses(3, "addedWhole"))).toBe(1);
  });

  it("is 1 for 3 items with this mistake and no verdict", () => {
    const events = Array.from({ length: 3 }, () => item("forgotLeftover", null)).flat();
    expect(mistakeWeight("forgotLeftover", events)).toBe(1);
  });
});
