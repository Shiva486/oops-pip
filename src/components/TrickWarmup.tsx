"use client";

import { useCallback, useEffect, useState } from "react";

import Equation from "@/components/Equation";
import IntroStage from "@/components/IntroStage";
import StrategyVisual from "@/components/visuals/StrategyVisual";
import {
  GO_LABEL,
  NEXT_LABEL,
  TRY_LINE,
  trickIntroLine,
  trickProblem,
  trickStrategyLine,
} from "@/lib/intro/copy";
import { correctAnswer } from "@/lib/math/problems";
import type { LessonId, VisualLevel } from "@/lib/math/types";

// "Pip's trick" (P3): before a lesson's first round, Pip plays one example
// through visual levels 0 → 1 → 2 and says the lesson's strategy line. Steps 0
// to 2 move on by themselves; a tap or Enter/Space jumps to the next step. The
// last step waits for "Let's go!", so the round never starts on its own.
// No countdown is shown (D11).

interface Step {
  level: VisualLevel;
  line: (lessonId: LessonId) => string;
  answer: boolean;     // show the correct answer in the equation
  autoMs: number | null;
}

const STEPS: readonly Step[] = [
  { level: 0, line: trickIntroLine, answer: false, autoMs: 1800 },
  { level: 1, line: trickStrategyLine, answer: false, autoMs: 2800 },
  { level: 2, line: trickStrategyLine, answer: true, autoMs: 2400 },
  { level: 2, line: () => TRY_LINE, answer: true, autoMs: null },
];

interface Props {
  lessonId: LessonId;
  speak: (text: string) => void;
  onDone: () => void;
}

export default function TrickWarmup({ lessonId, speak, onDone }: Props) {
  const [step, setStep] = useState(0);
  const problem = trickProblem(lessonId);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  const advance = useCallback(() => {
    if (last) onDone();
    else setStep((s) => s + 1);
  }, [last, onDone]);

  useEffect(() => {
    if (current.autoMs === null) return;
    const timer = window.setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), current.autoMs);
    return () => window.clearTimeout(timer);
  }, [step, current.autoMs]);

  const line = current.line(lessonId);
  // Steps 1 and 2 say the same line; speak it once, when it first appears.
  const lineId = step === 2 ? "trick:1" : `trick:${step}`;

  return (
    <IntroStage
      mood={last ? "happy" : "idle"}
      line={line}
      lineId={`${lessonId}:${lineId}`}
      advanceLabel={last ? GO_LABEL : NEXT_LABEL}
      onAdvance={advance}
      onSkip={last ? null : onDone}
      speak={speak}
    >
      <Equation
        problem={problem}
        right={current.answer ? String(correctAnswer(problem)) : ""}
        variant={current.answer ? "correct" : "pip"}
      />
      <div className="relative mx-auto h-[10rem] w-[21.5rem] max-w-full">
        <StrategyVisual problem={problem} level={current.level} />
      </div>
    </IntroStage>
  );
}
