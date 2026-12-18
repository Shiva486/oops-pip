import { LESSON_IDS } from "./types";
import type { Lesson, LessonId } from "./types";

export const LESSON_ORDER: readonly LessonId[] = LESSON_IDS;

// The lessons whose visual is built, in LESSON_ORDER order.
// Tasks in 06 extend it. Home shows a card only for these lessons.
export const PLAYABLE_LESSONS: readonly LessonId[] = ["L2", "L3"];

export const LESSONS: Record<LessonId, Lesson> = {
  L1: {
    id: "L1",
    name: "Count on",
    grade: "Grade 1",
    icon: "➡",
    op: "+",
    visual: "numberLine",
    mistakeIds: ["countStart", "countExtra"],
    strategy: "Start at the bigger number, then hop the smaller number",
  },
  L2: {
    id: "L2",
    name: "Make ten",
    grade: "Grade 1–2",
    icon: "🔟",
    op: "+",
    visual: "tenFrames",
    mistakeIds: ["forgotLeftover", "addedWhole"],
    strategy: "Fill the ten, then add what is left",
  },
  L3: {
    id: "L3",
    name: "Take away",
    grade: "Grade 2",
    icon: "➖",
    op: "-",
    visual: "tenFrames",
    mistakeIds: ["smallerFromBigger", "stoppedAtTen"],
    strategy: "Take away to get to ten, then take away the rest",
  },
};

export function isLessonId(value: string): value is LessonId {
  return (LESSON_IDS as readonly string[]).includes(value);
}
