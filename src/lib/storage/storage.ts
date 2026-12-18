import { z } from "zod";

import type { GameEvent } from "@/lib/engine/events";
import { PROMPT_VERSION } from "@/lib/lines/prompts";
import { CURRENT_VERSION, emptyState, migrate } from "@/lib/storage/migrate";
import type { StoredState } from "@/lib/storage/migrate";

export { CURRENT_VERSION, emptyState };
export type { StoredState };

export const STATE_KEY = "oopspip:state";
export const LINES_KEY = "oopspip:lines";
export const MAX_EVENTS = 5000;

// While there are more than MAX_EVENTS, removes every event of the oldest
// roundId. Called by saveState before writing.
export function capEvents(events: GameEvent[]): GameEvent[] {
  let kept = events;
  while (kept.length > MAX_EVENTS) {
    const oldest = kept[0].roundId;
    kept = kept.filter((e) => e.roundId !== oldest);
  }
  return kept;
}

// Reads STATE_KEY, runs migrate(), returns emptyState() on any error
// (no storage, blocked storage, text that is not JSON).
export function loadState(): StoredState {
  try {
    const text = window.localStorage.getItem(STATE_KEY);
    if (text === null) return emptyState();
    return migrate(JSON.parse(text));
  } catch {
    return emptyState();
  }
}

// Returns false if localStorage throws (blocked or full). Never throws.
export function saveState(state: StoredState): boolean {
  try {
    const capped: StoredState = { ...state, events: capEvents(state.events) };
    window.localStorage.setItem(STATE_KEY, JSON.stringify(capped));
    return true;
  } catch {
    return false;
  }
}

export const MAX_CACHED_LINES = 300;

// oopspip:lines holds { version: 1, promptVersion, entries: [{ key, text }] },
// oldest entry first (05b, section 5b.5).
const LinesStoreSchema = z.object({
  version: z.literal(1),
  promptVersion: z.number(),
  entries: z.array(z.object({ key: z.string(), text: z.string() })),
});
type LinesStore = z.infer<typeof LinesStoreSchema>;

// Reads LINES_KEY. Returns null on any error, and for a store written under
// another promptVersion (those lines came from a different prompt).
function readLinesStore(): LinesStore | null {
  try {
    const text = window.localStorage.getItem(LINES_KEY);
    if (text === null) return null;
    const parsed = LinesStoreSchema.safeParse(JSON.parse(text));
    if (!parsed.success || parsed.data.promptVersion !== PROMPT_VERSION) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function readCachedLine(key: string): string | null {
  const store = readLinesStore();
  if (store === null) return null;
  return store.entries.find((entry) => entry.key === key)?.text ?? null;
}

// Appends the line, and drops the oldest entries past MAX_CACHED_LINES.
// A store from another promptVersion is replaced. Never throws.
export function writeCachedLine(key: string, text: string): void {
  try {
    const store = readLinesStore() ?? { version: 1 as const, promptVersion: PROMPT_VERSION, entries: [] };
    const entries = store.entries.filter((entry) => entry.key !== key);
    entries.push({ key, text });
    while (entries.length > MAX_CACHED_LINES) entries.shift();
    window.localStorage.setItem(
      LINES_KEY,
      JSON.stringify({ version: 1, promptVersion: PROMPT_VERSION, entries }),
    );
  } catch {
    // Blocked or full: the line is simply not cached.
  }
}

