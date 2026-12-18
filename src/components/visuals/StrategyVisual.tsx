import type { ComponentType } from "react";

import DotGrid, { EmptyVisualBox } from "@/components/visuals/DotGrid";
import { LESSONS } from "@/lib/math/lessons";
import type { Problem, VisualKind, VisualLevel } from "@/lib/math/types";

interface Props {
  problem: Problem;
  level: VisualLevel;
}

// The number line comes in S1. Until then it is the empty box.
const NumberLinePlaceholder: ComponentType<Props> = () => <EmptyVisualBox />;

// One component per kind of visual. All geometry comes from strategySteps(problem).
const VISUALS: Record<VisualKind, ComponentType<Props>> = {
  tenFrames: DotGrid,
  numberLine: NumberLinePlaceholder,
};

export default function StrategyVisual({ problem, level }: Props) {
  const Visual = VISUALS[LESSONS[problem.lessonId].visual];
  return <Visual problem={problem} level={level} />;
}
