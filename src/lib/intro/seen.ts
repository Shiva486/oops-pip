// Whether the welcome and a lesson's trick warm-up have been seen (P3). Worked
// out from the event log, so nothing new is stored (decision D6).
// Pure: no React, Next.js or browser imports.
import type { GameEvent } from "@/lib/engine/events";
import type { LessonId } from "@/lib/math/types";

// The welcome shows on Home while the log is empty: a first visit, or after
// "Reset progress". Skipping it and leaving before playing shows it again.
export function needsWelcome(events: readonly GameEvent[]): boolean {
  return events.length === 0;
}

// The trick warm-up shows until a round of that lesson has been started.
export function needsTrick(lessonId: LessonId, events: readonly GameEvent[]): boolean {
  return !events.some((e) => e.type === "round_started" && e.lessonId === lessonId);
}
