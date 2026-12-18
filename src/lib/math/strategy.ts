import type { LessonId, Problem } from "./types";

export interface StrategySteps {
  first: number;    // L1: the bigger number.  L2: a.  L3: a.
  stepOne: number;  // L1: the smaller number. L2: 10 − a.  L3: a − 10.
  stepTwo: number;  // L1: 0.  L2: b − (10 − a).  L3: b − (a − 10).
  trail: number[];  // L1: each landing, e.g. [7, 8, 9].  L2, L3: [10].
}

const STEPS: Record<LessonId, (p: Problem) => StrategySteps> = {
  L1: (p) => {
    const first = Math.max(p.a, p.b);
    const stepOne = Math.min(p.a, p.b);
    return {
      first,
      stepOne,
      stepTwo: 0,
      trail: Array.from({ length: stepOne }, (_, i) => first + 1 + i),
    };
  },
  L2: (p) => ({
    first: p.a,
    stepOne: 10 - p.a,
    stepTwo: p.b - (10 - p.a),
    trail: [10],
  }),
  L3: (p) => ({
    first: p.a,
    stepOne: p.a - 10,
    stepTwo: p.b - (p.a - 10),
    trail: [10],
  }),
};

// The visuals and the line validators both read the strategy from here.
export function strategySteps(p: Problem): StrategySteps {
  return STEPS[p.lessonId](p);
}
