import { describe, expect, it } from "vitest";
import { deriveItems } from "./derive";
import type { GameEvent } from "./events";
import type { MistakeId, Problem } from "@/lib/math/types";

// L2 8+6: correct answer 14. forgotLeftover shows 10.
const P: Problem = { lessonId: "L2", a: 8, b: 6 };

function shown(roundId: string, mistakeId: MistakeId | null, index = 0): GameEvent {
  return {
    type: "item_shown", t: 1, roundId, index, problem: P, mistakeId,
    shownAnswer: mistakeId === null ? 14 : 10,
  };
}
function verdict(roundId: string, v: "yes" | "oops", index = 0): GameEvent {
  return { type: "verdict", t: 2, roundId, index, verdict: v, ms: 900 };
}
function tryFix(roundId: string, value: number, index = 0): GameEvent {
  return { type: "fix_try", t: 3, roundId, index, value };
}
function help(roundId: string, level: 1 | 2, index = 0): GameEvent {
  return { type: "help_used", t: 3, roundId, index, level };
}
function done(roundId: string, index = 0): GameEvent {
  return { type: "item_done", t: 4, roundId, index };
}

describe("deriveItems", () => {
  it("Pip right, verdict yes: accept, credit 1, done", () => {
    const [r] = deriveItems([shown("r1", null), verdict("r1", "yes"), done("r1")]);
    expect(r.outcome).toBe("accept");
    expect(r.credit).toBe(1);
    expect(r.done).toBe(true);
  });

  it("Pip wrong, verdict oops, one correct fix: catch, credit 1", () => {
    const [r] = deriveItems([
      shown("r1", "forgotLeftover"), verdict("r1", "oops"), tryFix("r1", 14), done("r1"),
    ]);
    expect(r.outcome).toBe("catch");
    expect(r.credit).toBe(1);
  });

  it("Pip wrong, verdict oops, a wrong then a correct fix: credit 1, 2 tries", () => {
    const [r] = deriveItems([
      shown("r1", "forgotLeftover"), verdict("r1", "oops"),
      tryFix("r1", 12), tryFix("r1", 14), done("r1"),
    ]);
    expect(r.credit).toBe(1);
    expect(r.tries).toEqual([12, 14]);
  });

  it("Pip wrong, verdict oops, two wrong fixes: catch, credit 0", () => {
    const [r] = deriveItems([
      shown("r1", "forgotLeftover"), verdict("r1", "oops"),
      tryFix("r1", 12), tryFix("r1", 13), done("r1"),
    ]);
    expect(r.outcome).toBe("catch");
    expect(r.credit).toBe(0);
  });

  it("Pip wrong, verdict yes, one correct fix: miss, credit 0", () => {
    const [r] = deriveItems([
      shown("r1", "forgotLeftover"), verdict("r1", "yes"), tryFix("r1", 14), done("r1"),
    ]);
    expect(r.outcome).toBe("miss");
    expect(r.credit).toBe(0);
  });

  it("Pip right, verdict oops: falseAlarm, credit 0", () => {
    const [r] = deriveItems([shown("r1", null), verdict("r1", "oops"), done("r1")]);
    expect(r.outcome).toBe("falseAlarm");
    expect(r.credit).toBe(0);
  });

  it("a catch with two help_used events: helpTaps 2, credit 1", () => {
    const [r] = deriveItems([
      shown("r1", "forgotLeftover"), verdict("r1", "oops"),
      help("r1", 1), help("r1", 2), tryFix("r1", 14), done("r1"),
    ]);
    expect(r.helpTaps).toBe(2);
    expect(r.credit).toBe(1);
  });

  it("item_shown only: verdict null, outcome null, not done, credit 0", () => {
    const [r] = deriveItems([shown("r1", "forgotLeftover")]);
    expect(r.verdict).toBeNull();
    expect(r.outcome).toBeNull();
    expect(r.done).toBe(false);
    expect(r.credit).toBe(0);
  });

  it("two rounds that both have index 0 give 2 records, one per roundId", () => {
    const records = deriveItems([
      shown("r1", null), verdict("r1", "yes"), done("r1"),
      shown("r2", "forgotLeftover"), verdict("r2", "oops"),
    ]);
    expect(records).toHaveLength(2);
    expect(records.map((r) => r.roundId)).toEqual(["r1", "r2"]);
    expect(records[0].outcome).toBe("accept");
    expect(records[1].outcome).toBe("catch");
  });
});
