import { z } from "zod";

import { GameEventSchema } from "@/lib/engine/events";
import type { GameEvent } from "@/lib/engine/events";

// The version, the shape and the empty value live here so that storage.ts can
// import migrate() without a cycle. storage.ts re-exports all three.
export const CURRENT_VERSION = 1;

export interface StoredState {
  version: 1;
  events: GameEvent[];
  settings: { readAloud: boolean };
}

export function emptyState(): StoredState {
  return { version: 1, events: [], settings: { readAloud: true } };
}

// MIGRATIONS[n] turns data of version n into the shape of version n + 1.
// Empty in version 1. To ship version 2: add MIGRATIONS[1], set CURRENT_VERSION
// to 2, and add a test that feeds a saved version 1 value through migrate.
const MIGRATIONS: Record<number, (data: unknown) => unknown> = {};

// The envelope. Events are checked one by one afterwards.
const EnvelopeSchema = z.object({
  version: z.literal(CURRENT_VERSION),
  events: z.array(z.unknown()),
  settings: z.object({ readAloud: z.boolean() }),
});

// Never throws. Anything it cannot use gives emptyState().
export function migrate(raw: unknown): StoredState {
  if (typeof raw !== "object" || raw === null) return emptyState();
  let version = (raw as { version?: unknown }).version;
  if (typeof version !== "number") return emptyState();
  if (version > CURRENT_VERSION) return emptyState();   // data from a newer build

  let data: unknown = raw;
  while (version < CURRENT_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) return emptyState();
    data = step(data);
    version += 1;
  }

  const envelope = EnvelopeSchema.safeParse(data);
  if (!envelope.success) return emptyState();

  const events: GameEvent[] = [];
  for (const candidate of envelope.data.events) {
    const parsed = GameEventSchema.safeParse(candidate);
    if (parsed.success) events.push(parsed.data);
  }
  return { version: 1, events, settings: envelope.data.settings };
}
