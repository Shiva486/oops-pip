import type { Mistake, MistakeId, Problem } from "./types";

export const MISTAKES: Record<MistakeId, Mistake> = {
  countStart: {
    id: "countStart",
    lessonId: "L1",
    label: "Counts the starting number",
    apply: (p) => p.a + p.b - 1,
    explainIntent: "I counted the number I started on",
    fixStrategy: "Start at the bigger number, then hop the smaller number",
  },
  countExtra: {
    id: "countExtra",
    lessonId: "L1",
    label: "Counts one too many",
    apply: (p) => p.a + p.b + 1,
    explainIntent: "I hopped one time too many",
    fixStrategy: "Start at the bigger number, then hop the smaller number",
  },
  forgotLeftover: {
    id: "forgotLeftover",
    lessonId: "L2",
    label: "Forgets the leftover",
    apply: () => 10,
    explainIntent: "I made ten and forgot the dots left over",
    fixStrategy: "Fill the ten, then add what is left",
  },
  addedWhole: {
    id: "addedWhole",
    lessonId: "L2",
    label: "Adds the whole second number",
    apply: (p) => 10 + p.b,
    explainIntent: "I made ten, then added the whole number again",
    fixStrategy: "Fill the ten, then add what is left",
  },
  smallerFromBigger: {
    id: "smallerFromBigger",
    lessonId: "L3",
    label: "Takes the small digit from the big one",
    apply: (p) => 20 + p.b - p.a,
    explainIntent: "I took the small number from the big one in the ones",
    fixStrategy: "Take away to get to ten, then take away the rest",
  },
  stoppedAtTen: {
    id: "stoppedAtTen",
    lessonId: "L3",
    label: "Stops at ten",
    apply: () => 10,
    explainIntent: "I got to ten and stopped too soon",
    fixStrategy: "Take away to get to ten, then take away the rest",
  },
  stuck: {
    id: "stuck",
    lessonId: "any",
    label: "Sticks the numbers together",
    apply: (p) => Number(`${p.a}${p.b}`),
    explainIntent: "I stuck the numbers together",
    fixStrategy: "The lesson's own strategy",
  },
};

// Returns Pip's wrong answer. Throws if the mistake is not "stuck"
// and does not belong to p.lessonId.
export function applyMistake(mistakeId: MistakeId, p: Problem): number {
  const mistake = MISTAKES[mistakeId];
  if (mistake.lessonId !== "any" && mistake.lessonId !== p.lessonId) {
    throw new Error(`applyMistake: ${mistakeId} does not belong to lesson ${p.lessonId}`);
  }
  return mistake.apply(p);
}
