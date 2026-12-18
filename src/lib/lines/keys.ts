import { LESSONS } from "@/lib/math/lessons";
import { usableProblems } from "@/lib/math/problems";
import type { LessonMistakeId, Problem } from "@/lib/math/types";

export type LineKind = "oops" | "aha";

export interface LineContext {
  kind: LineKind;
  problem: Problem;
  mistakeId: LessonMistakeId | null;   // set for "oops", null for "aha"
}

// True when the problem is in usableProblems(lessonId), and either
// kind is "oops" and mistakeId is one of the lesson's mistakes,
// or kind is "aha" and mistakeId is null.
export function isValidContext(ctx: LineContext): boolean {
  const { kind, problem, mistakeId } = ctx;
  const inLesson = usableProblems(problem.lessonId).some(
    (p) => p.a === problem.a && p.b === problem.b,
  );
  if (!inLesson) return false;
  if (kind === "oops") {
    return mistakeId !== null && LESSONS[problem.lessonId].mistakeIds.includes(mistakeId);
  }
  return mistakeId === null;
}

// "oops|L2|forgotLeftover|8|6" or "aha|L2|-|8|6"
export function lineKey(ctx: LineContext): string {
  const { kind, problem, mistakeId } = ctx;
  return [kind, problem.lessonId, mistakeId ?? "-", problem.a, problem.b].join("|");
}
