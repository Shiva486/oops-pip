import { describe, expect, it } from "vitest";
import type { GameEvent } from "@/lib/engine/events";
import { migrate } from "./migrate";
import { capEvents, emptyState, MAX_EVENTS } from "./storage";

const THREE_EVENTS: GameEvent[] = [
  { type: "round_started", t: 1, roundId: "r1", lessonId: "L2", seed: 42, tutorial: true },
  {
    type: "item_shown", t: 2, roundId: "r1", index: 0,
    problem: { lessonId: "L2", a: 8, b: 6 }, mistakeId: "stuck", shownAnswer: 86,
  },
  { type: "verdict", t: 3, roundId: "r1", index: 0, verdict: "oops", ms: 700 },
];

describe("migrate", () => {
  it("gives emptyState() for null, a string and an empty object", () => {
    expect(migrate(null)).toEqual(emptyState());
    expect(migrate("x")).toEqual(emptyState());
    expect(migrate({})).toEqual(emptyState());
  });

  it("returns a valid version 1 value with 3 events unchanged", () => {
    const value = { version: 1, events: THREE_EVENTS, settings: { readAloud: false } };
    expect(migrate(value)).toEqual(value);
  });

  it("keeps 2 valid events and drops 1 event of an unknown type", () => {
    const value = {
      version: 1,
      events: [THREE_EVENTS[0], { type: "teleport", t: 1, roundId: "r1" }, THREE_EVENTS[1]],
      settings: { readAloud: true },
    };
    expect(migrate(value).events).toEqual([THREE_EVENTS[0], THREE_EVENTS[1]]);
  });

  it("gives emptyState() for data from a newer version", () => {
    expect(migrate({ version: 99, events: [], settings: { readAloud: true } })).toEqual(
      emptyState(),
    );
  });

  it("gives emptyState() for version 1 with no settings", () => {
    expect(migrate({ version: 1, events: THREE_EVENTS })).toEqual(emptyState());
  });

  it("capEvents on 5010 events in rounds of 30 leaves 4980 and drops the oldest roundId", () => {
    const events: GameEvent[] = [];
    for (let round = 0; round < 167; round++) {
      for (let i = 0; i < 30; i++) {
        events.push({ type: "round_done", t: 1, roundId: `r${round}` });
      }
    }
    expect(events).toHaveLength(5010);
    const capped = capEvents(events);
    expect(capped).toHaveLength(4980);
    expect(capped.length).toBeLessThanOrEqual(MAX_EVENTS);
    expect(capped.some((e) => e.roundId === "r0")).toBe(false);
    expect(capped[0].roundId).toBe("r1");
  });
});
