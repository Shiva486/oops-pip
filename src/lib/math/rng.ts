import type { Rng } from "./types";

// mulberry32. The same seed always gives the same sequence.
export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(min: number, max: number): number {
    return min + Math.floor(next() * (max - min + 1));
  }

  function pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error("pick: empty array");
    return items[int(0, items.length - 1)];
  }

  function weighted<T>(items: readonly T[], weights: readonly number[]): T {
    if (items.length === 0 || items.length !== weights.length) {
      throw new Error("weighted: items and weights must be the same non-zero length");
    }
    const total = weights.reduce((sum, w) => sum + w, 0);
    if (!(total > 0)) throw new Error("weighted: total weight must be positive");
    const r = next() * total;
    let acc = 0;
    let lastPositive = 0;
    for (let i = 0; i < items.length; i++) {
      if (weights[i] <= 0) continue;
      acc += weights[i];
      lastPositive = i;
      if (r < acc) return items[i];
    }
    return items[lastPositive];
  }

  function shuffle<T>(items: readonly T[]): T[] {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  return { next, int, pick, weighted, shuffle };
}
