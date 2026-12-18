import type { GameEvent } from "@/lib/engine/events";
import { mistakeWeight } from "@/lib/engine/weights";
import { LESSONS } from "@/lib/math/lessons";
import { applyMistake } from "@/lib/math/mistakes";
import { correctAnswer, usableProblems } from "@/lib/math/problems";
import type { LessonId, MistakeId, PlannedItem, Rng } from "@/lib/math/types";

export const ROUND_SIZE = 10;

const NORMAL_WRONG = [4, 5, 6] as const;   // wrong items in a normal round
const TUTORIAL_WRONG = [4, 5] as const;    // wrong items besides `stuck`
const BOOSTED_WRONG = 6;                   // when a mistake has weight >= 2
const BASE_PER_MISTAKE = 2;
const MAX_RUN = 3;
const MAX_SHUFFLES = 100;

// True when the log holds no verdict event, in any lesson.
export function isTutorial(events: readonly GameEvent[]): boolean {
  return !events.some((e) => e.type === "verdict");
}

// The longest run of slots with the same truth (right or wrong).
function longestRun(slots: readonly (MistakeId | null)[]): number {
  let longest = 0;
  let run = 0;
  let previous: boolean | null = null;
  for (const slot of slots) {
    const wrong = slot !== null;
    run = wrong === previous ? run + 1 : 1;
    previous = wrong;
    longest = Math.max(longest, run);
  }
  return longest;
}

// Follows the four planning steps in 03, section 3.4. Always returns 10 items.
export function planRound(
  lessonId: LessonId,
  events: readonly GameEvent[],
  rng: Rng,
): PlannedItem[] {
  const mistakeIds = LESSONS[lessonId].mistakeIds;
  const mistakeCount = mistakeIds.length;
  const weights = mistakeIds.map((id) => mistakeWeight(id, events));
  const tutorial = isTutorial(events);
  const boosted = weights.some((w) => w >= 2);

  // Step 1: how many wrong items (not counting `stuck`).
  const drawn = boosted
    ? BOOSTED_WRONG
    : rng.pick(tutorial ? TUTORIAL_WRONG : NORMAL_WRONG);
  const wrongCount = Math.max(drawn, BASE_PER_MISTAKE * mistakeCount);

  // Step 2: 2 wrong items per mistake, then a weighted draw for the rest.
  const perMistake = mistakeIds.map(() => BASE_PER_MISTAKE);
  const positions = mistakeIds.map((_, i) => i);
  for (let i = BASE_PER_MISTAKE * mistakeCount; i < wrongCount; i++) {
    perMistake[rng.weighted(positions, weights)] += 1;
  }
  const slots: (MistakeId | null)[] = [];
  mistakeIds.forEach((id, i) => {
    for (let k = 0; k < perMistake[i]; k++) slots.push(id);
  });
  const slotCount = tutorial ? ROUND_SIZE - 1 : ROUND_SIZE;
  while (slots.length < slotCount) slots.push(null);

  // Step 3: shuffle until no more than 3 in a row share a truth.
  // A tutorial round keeps `stuck` fixed in slot 1.
  let order: (MistakeId | null)[] = [];
  for (let attempt = 0; attempt < MAX_SHUFFLES; attempt++) {
    const shuffled = rng.shuffle(slots);
    order = tutorial ? ["stuck", ...shuffled] : shuffled;
    if (longestRun(order) <= MAX_RUN) break;
  }

  // Step 4: a different usable problem for each slot.
  const problems = rng.shuffle(usableProblems(lessonId)).slice(0, ROUND_SIZE);

  return order.map((mistakeId, index) => {
    const problem = problems[index];
    const correct = correctAnswer(problem);
    return {
      index,
      problem,
      mistakeId,
      correctAnswer: correct,
      shownAnswer: mistakeId === null ? correct : applyMistake(mistakeId, problem),
    };
  });
}
