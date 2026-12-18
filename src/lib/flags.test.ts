import { describe, expect, it } from "vitest";
import { parseFlags } from "./flags";

describe("parseFlags", () => {
  it("gives seed null, debug false, llm true, pack true for {}", () => {
    expect(parseFlags({})).toEqual({ seed: null, debug: false, llm: true, pack: true });
  });

  it("reads seed 42, debug on, llm off, pack off", () => {
    expect(parseFlags({ seed: "42", debug: "1", llm: "off", pack: "off" })).toEqual({
      seed: 42, debug: true, llm: false, pack: false,
    });
  });

  it("gives seed null for abc, -1 and an array", () => {
    expect(parseFlags({ seed: "abc" }).seed).toBeNull();
    expect(parseFlags({ seed: "-1" }).seed).toBeNull();
    expect(parseFlags({ seed: ["1", "2"] }).seed).toBeNull();
  });
});
