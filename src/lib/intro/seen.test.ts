import { describe, expect, it } from "vitest";

import type { GameEvent } from "@/lib/engine/events";
import { needsTrick, needsWelcome } from "./seen";

const started = (lessonId: "L2" | "L3", t: number): GameEvent => ({
  type: "round_started",
  t,
  roundId: `r${t}`,
  lessonId,
  seed: 1,
  tutorial: true,
});

describe("needsWelcome", () => {
  it("is true for an empty log and false once anything is logged", () => {
    expect(needsWelcome([])).toBe(true);
    expect(needsWelcome([started("L2", 1)])).toBe(false);
  });
});

describe("needsTrick", () => {
  it("is true until a round of that lesson has started", () => {
    expect(needsTrick("L2", [])).toBe(true);
    expect(needsTrick("L2", [started("L2", 1)])).toBe(false);
  });

  it("counts each lesson on its own", () => {
    const log = [started("L2", 1)];
    expect(needsTrick("L3", log)).toBe(true);
    expect(needsTrick("L3", [...log, started("L3", 2)])).toBe(false);
  });
});
