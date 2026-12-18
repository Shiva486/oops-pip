// Fixed lines for the welcome and for "Pip's trick" (P3). No LLM text is used
// here. Every line keeps the copy rules in 02, section 2.4: at most 12 words and
// 80 characters, Pip speaks as "I". copy.test.ts checks them.
// Pure: no React, Next.js or browser imports.
import { LESSONS } from "@/lib/math/lessons";
import type { LessonId, Problem } from "@/lib/math/types";

export interface WelcomeBeat {
  line: string;
  showVerdictButtons: boolean;   // beat 2 shows Yes! and Oops!, highlighted
}

export const WELCOME_BEATS: readonly WelcomeBeat[] = [
  { line: "Hi! I'm Pip. I'm learning math!", showVerdictButtons: false },
  { line: "Is my answer right? Tap Yes! A mistake? Tap Oops!", showVerdictButtons: true },
  { line: "Then show me how to fix it. You're my helper!", showVerdictButtons: false },
];

export const NEXT_LABEL = "Next";
export const GO_LABEL = "Let's go!";
export const SKIP_LABEL = "Skip";

// The example each lesson's trick is shown on: the problems 03 and 05d use.
// Keyed by lesson id, so a new lesson must add one (no `if` on a lesson id).
export const TRICK_EXAMPLES: Record<LessonId, { a: number; b: number }> = {
  L1: { a: 6, b: 3 },
  L2: { a: 8, b: 6 },
  L3: { a: 13, b: 4 },
};

export function trickProblem(lessonId: LessonId): Problem {
  return { lessonId, ...TRICK_EXAMPLES[lessonId] };
}

export function trickIntroLine(lessonId: LessonId): string {
  return `Here's my trick for ${LESSONS[lessonId].name}!`;
}

// The lesson's strategy line (03, section 3.3), as Pip says it.
export function trickStrategyLine(lessonId: LessonId): string {
  return LESSONS[lessonId].strategy;
}

export const TRY_LINE = "Now I'll try. Watch my answers!";
