import type { LineContext } from "@/lib/lines/keys";
import type { LessonId, LessonMistakeId } from "@/lib/math/types";

// The fixed lines used when no pack, cached or model line exists. The oops
// endings rotate "Good catch!", "Thanks, teacher!" and "Silly me!", so one
// phrase is not heard on every mistake. fixed.test.ts checks the copy rules.
export const STUCK_LINE = "Oops! I stuck the numbers together. Good catch!";

export const OOPS_FALLBACK: Record<LessonMistakeId, string> = {
  countStart: "Oops! I counted the number I started on. Thanks, teacher!",
  countExtra: "Oops! I hopped one time too many. Silly me!",
  forgotLeftover: "Oops! I made ten, then forgot the rest. Good catch!",
  addedWhole: "Oops! I made ten, then added too many. Thanks, teacher!",
  smallerFromBigger: "Oops! I took the little number from the big one. Silly me!",
  stoppedAtTen: "Oops! I got to ten and stopped too soon. Good catch!",
};

export const AHA_FALLBACK: Record<LessonId, string> = {
  L1: "Oh, I get it! Start at the big number, then hop on.",
  L2: "Oh, I get it! Fill the ten, then add the rest.",
  L3: "Oh, I get it! Take away to ten, then take the rest.",
};

// The fixed line for a context. An "oops" context without a mistake has no
// line of its own, so it gets the lesson's "aha" line.
export function fallbackLine(ctx: LineContext): string {
  if (ctx.kind === "oops" && ctx.mistakeId !== null) return OOPS_FALLBACK[ctx.mistakeId];
  return AHA_FALLBACK[ctx.problem.lessonId];
}
