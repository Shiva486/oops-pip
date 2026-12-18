import { LESSONS } from "@/lib/math/lessons";
import type { Op, Problem } from "@/lib/math/types";

// The screen shows "-" as "−". That mapping lives only here (05a, section 5a.3).
const SYMBOL: Record<Op, string> = { "+": "+", "-": "−" };
const SPOKEN: Record<Op, string> = { "+": "plus", "-": "minus" };

type Variant = "pip" | "input" | "correct";

interface Props {
  problem: Problem;
  right: string;
  variant: Variant;
  // Raised by one on each wrong try. The answer box shakes once when it changes.
  shake?: number;
}

const BOX: Record<Variant, string> = {
  pip: "bg-white",
  input: "bg-[var(--highlight)]",
  correct: "bg-white",
};

// Shows "a op b = right". The answer sits in a box.
export default function Equation({ problem, right, variant, shake = 0 }: Props) {
  const op = LESSONS[problem.lessonId].op;
  const shown = variant === "input" && right.length < 2 ? `${right}_` : right;
  const spoken = right === "" ? "blank" : right;

  return (
    <div
      role="group"
      aria-label={`${problem.a} ${SPOKEN[op]} ${problem.b} equals ${spoken}`}
      className="flex h-16 items-center justify-center gap-3 whitespace-nowrap text-[40px] font-bold leading-none"
    >
      <span aria-hidden="true">
        {problem.a} {SYMBOL[op]} {problem.b} =
      </span>
      <span
        key={shake}
        aria-hidden="true"
        className={`flex h-14 min-w-[84px] items-center justify-center rounded-xl border-4 border-[var(--ink)] px-2 ${BOX[variant]} ${shake > 0 ? "shake" : ""}`}
      >
        {shown}
      </span>
      {variant === "correct" && <span aria-hidden="true">✓</span>}
    </div>
  );
}
