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

// The words that describe the steps of one problem, for the "aha" prompt
// (05c, section 5c.6). `c` is the correct answer. It is worked out from the
// steps, because problems.ts imports mistakes.ts, which imports this file.
const DETAIL: Record<LessonId, (p: Problem, s: StrategySteps) => string> = {
  L1: (_p, s) => `start at ${s.first}, hop ${s.stepOne} times, land on ${s.first + s.stepOne}`,
  L2: (p, s) => `${p.a} and ${s.stepOne} make 10, then ${s.stepTwo} more makes ${10 + s.stepTwo}`,
  L3: (_p, s) => `take away ${s.stepOne} to reach 10, then ${s.stepTwo} more, and ${10 - s.stepTwo} are left`,
};

export function strategyDetail(p: Problem): string {
  return DETAIL[p.lessonId](p, strategySteps(p));
}
