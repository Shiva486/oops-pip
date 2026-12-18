export const LESSON_IDS = ["L1", "L2", "L3"] as const;   // "G3" is added on the call (07, X2)
export type LessonId = (typeof LESSON_IDS)[number];
export type Op = "+" | "-";                 // "x" is added on the call
export type VisualKind = "numberLine" | "tenFrames";   // "array" is added on the call
export type VisualLevel = 0 | 1 | 2;

export const LESSON_MISTAKE_IDS = [
  "countStart", "countExtra", "forgotLeftover", "addedWhole",
  "smallerFromBigger", "stoppedAtTen",
] as const;   // the ONLY list of lesson mistake ids. Types and Zod enums derive from it.
export type LessonMistakeId = (typeof LESSON_MISTAKE_IDS)[number];
export type MistakeId = LessonMistakeId | "stuck";

export interface Problem { lessonId: LessonId; a: number; b: number; }

export interface Lesson {
  id: LessonId;
  name: string;            // "Make ten"
  grade: string;           // "Grade 1–2"
  icon: string;            // one emoji
  op: Op;
  visual: VisualKind;
  mistakeIds: readonly LessonMistakeId[];   // 2 per lesson today; 2 or 3 allowed
  strategy: string;        // the fixStrategy text from 03, section 3.3
}

export interface Mistake {
  id: MistakeId;
  lessonId: LessonId | "any";
  label: string;
  apply: (p: Problem) => number;
  explainIntent: string;
  fixStrategy: string;
}

export interface PlannedItem {
  index: number;               // 0–9
  problem: Problem;
  mistakeId: MistakeId | null; // null means Pip is right
  correctAnswer: number;
  shownAnswer: number;         // equals correctAnswer when mistakeId is null
}

export type Verdict = "yes" | "oops";
export type Outcome = "accept" | "catch" | "miss" | "falseAlarm";

export interface Rng {
  next(): number;                         // float in [0, 1)
  int(min: number, max: number): number;  // integer, both ends included
  pick<T>(items: readonly T[]): T;
  weighted<T>(items: readonly T[], weights: readonly number[]): T;
  shuffle<T>(items: readonly T[]): T[];   // returns a new array
}
