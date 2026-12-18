export interface ResolveFlags { llm: boolean; pack: boolean; }
export interface PlayFlags extends ResolveFlags {
  seed: number | null;   // ?seed=42 gives 42. Anything but 1–9 digits gives null
  debug: boolean;        // true only for ?debug=1
}

const SEED_PATTERN = /^\d{1,9}$/;

// ?intro=1 forces the welcome and the trick warm-up (P3, for demos). It is a
// separate function so PlayFlags keeps the shape that 05d and its tests use.
export function introForced(sp: Record<string, string | string[] | undefined>): boolean {
  return sp.intro === "1";
}

// llm is false only for ?llm=off. pack is false only for ?pack=off.
export function parseFlags(
  sp: Record<string, string | string[] | undefined>,
): PlayFlags {
  const seed = sp.seed;
  return {
    seed: typeof seed === "string" && SEED_PATTERN.test(seed) ? Number(seed) : null,
    debug: sp.debug === "1",
    llm: sp.llm !== "off",
    pack: sp.pack !== "off",
  };
}
