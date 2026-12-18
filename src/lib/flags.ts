export interface ResolveFlags { llm: boolean; pack: boolean; }
export interface PlayFlags extends ResolveFlags {
  seed: number | null;   // ?seed=42 gives 42. Anything but 1–9 digits gives null
  debug: boolean;        // true only for ?debug=1
}

const SEED_PATTERN = /^\d{1,9}$/;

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
