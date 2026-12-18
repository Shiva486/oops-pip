import { LESSONS } from "./lessons";
import { applyMistake } from "./mistakes";
import type { LessonId, Op, Problem } from "./types";

// The arithmetic, per operator.
const ARITHMETIC: Record<Op, (a: number, b: number) => number> = {
  "+": (a, b) => a + b,
  "-": (a, b) => a - b,
};

// The raw problem space per lesson (03, section 3.2), in a fixed order:
// a ascending, then b ascending.
const SPACES: Record<LessonId, (a: number, b: number) => boolean> = {
  // The bigger number is 3–8, the smaller is 2–4, a ≠ b, a + b ≤ 10.
  L1: (a, b) => {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    return big >= 3 && big <= 8 && small >= 2 && small <= 4 && a !== b && a + b <= 10;
  },
  // a is 7–9; b runs from 11 − a up to a.
  L2: (a, b) => a >= 7 && a <= 9 && b >= 11 - a && b <= a,
  // a is 11–18; b runs from a − 9 up to 9.
  L3: (a, b) => a >= 11 && a <= 18 && b >= a - 9 && b <= 9,
};

// The largest operand any space uses.
const MAX_OPERAND = 18;

export function correctAnswer(p: Problem): number {
  return ARITHMETIC[LESSONS[p.lessonId].op](p.a, p.b);
}

export function allProblems(lessonId: LessonId): Problem[] {
  const inSpace = SPACES[lessonId];
  const out: Problem[] = [];
  for (let a = 1; a <= MAX_OPERAND; a++) {
    for (let b = 1; b <= MAX_OPERAND; b++) {
      if (inSpace(a, b)) out.push({ lessonId, a, b });
    }
  }
  return out;
}

// False if any of the lesson's mistakes or "stuck" gives the correct answer,
// a negative number, or the same answer as another of them.
export function isUsable(p: Problem): boolean {
  const wrong = [...LESSONS[p.lessonId].mistakeIds, "stuck" as const].map((id) =>
    applyMistake(id, p),
  );
  const all = [correctAnswer(p), ...wrong];
  return all.every((n) => n >= 0) && new Set(all).size === all.length;
}

export function usableProblems(lessonId: LessonId): Problem[] {
  return allProblems(lessonId).filter(isUsable);
}

export function checkAnswer(p: Problem, value: number): boolean {
  return value === correctAnswer(p);
}
