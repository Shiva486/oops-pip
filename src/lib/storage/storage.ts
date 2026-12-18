import type { GameEvent } from "@/lib/engine/events";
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
