import { strategySteps } from "./strategy";
import type { LessonMistakeId, Mistake, MistakeId, Problem } from "./types";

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

// What Pip did, in words, for the "oops" prompt (05c, section 5c.6).
// `w` is Pip's wrong answer; `s1` and `s2` are stepOne and stepTwo.
const DETAIL: Record<
  LessonMistakeId,
  (p: Problem, w: number, s1: number, s2: number) => string
> = {
  countStart: (p, w) =>
    `said ${Math.max(p.a, p.b)} for the first hop, so landed on ${w}, one hop short`,
  countExtra: (p, w) => {
    const small = Math.min(p.a, p.b);
    return `hopped ${small + 1} times instead of ${small} and landed on ${w}`;
  },
  forgotLeftover: (p, _w, s1, s2) =>
    `used ${s1} of the ${p.b} to make 10, then forgot the ${s2} left over`,
  addedWhole: (p, w, _s1, s2) =>
    `made 10, then added all ${p.b} instead of the ${s2} left over, and got ${w}`,
  smallerFromBigger: (p, w, s1) =>
    `in the ones, took ${s1} from ${p.b} instead of taking ${p.b} from ${p.a}, and got ${w}`,
  stoppedAtTen: (_p, _w, s1, s2) =>
    `took away ${s1} to get to 10, then forgot to take away ${s2} more`,
};

export function mistakeDetail(mistakeId: LessonMistakeId, p: Problem): string {
  const { stepOne, stepTwo } = strategySteps(p);
  return DETAIL[mistakeId](p, applyMistake(mistakeId, p), stepOne, stepTwo);
}
