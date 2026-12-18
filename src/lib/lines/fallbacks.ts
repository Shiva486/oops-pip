import type { LineContext } from "@/lib/lines/keys";
import type { LessonId, LessonMistakeId } from "@/lib/math/types";

export const STUCK_LINE = "Oops! I stuck the numbers together!";

export const OOPS_FALLBACK: Record<LessonMistakeId, string> = {
  countStart: "Oops! I counted the number I started on!",
  countExtra: "Oops! I hopped one time too many!",
  forgotLeftover: "Oops! I made ten and forgot the rest!",
  addedWhole: "Oops! I made ten, then added too many!",
  smallerFromBigger: "Oops! I took the little number from the big one!",
  stoppedAtTen: "Oops! I got to ten and stopped too soon!",
};

export const AHA_FALLBACK: Record<LessonId, string> = {
  L1: "Start at the big number. Then hop on!",
  L2: "Fill the ten first. Then add the rest!",
  L3: "Take away to ten. Then take the rest!",
};

// The fixed line for a context. An "oops" context without a mistake has no
// line of its own, so it gets the lesson's "aha" line.
export function fallbackLine(ctx: LineContext): string {
  if (ctx.kind === "oops" && ctx.mistakeId !== null) return OOPS_FALLBACK[ctx.mistakeId];
  return AHA_FALLBACK[ctx.problem.lessonId];
}
