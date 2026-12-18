import { describe, expect, it } from "vitest";
import { createRng } from "./rng";

function draw(seed: number, n: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.next());
}

describe("createRng", () => {
  it("gives equal sequences for the same seed (42, 20 calls)", () => {
    expect(draw(42, 20)).toEqual(draw(42, 20));
  });

  it("gives different sequences for seeds 1 and 2", () => {
    expect(draw(1, 5)).not.toEqual(draw(2, 5));
  });

  it("int(1, 6) stays in 1–6 and hits every value in 1000 draws", () => {
    const rng = createRng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const v = rng.int(1, 6);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(6);
      expect(Number.isInteger(v)).toBe(true);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("shuffle keeps the same members and leaves the input unchanged", () => {
    const input = [1, 2, 3, 4, 5];
    const out = createRng(3).shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("weighted(['a', 'b'], [0, 1]) always gives 'b' in 100 draws", () => {
    const rng = createRng(11);
    for (let i = 0; i < 100; i++) {
      expect(rng.weighted(["a", "b"], [0, 1])).toBe("b");
    }
  });
});
