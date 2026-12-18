import type { ReactNode } from "react";

import { strategySteps } from "@/lib/math/strategy";
import type { StrategySteps } from "@/lib/math/strategy";
import type { LessonId, Problem, VisualLevel } from "@/lib/math/types";

// Every visual fits a box 344 px wide and 160 px high (03, section 3.7).
const BOX_W = 344;
const BOX_H = 160;
const BOX_CLASS = "h-[160px] w-[344px] max-w-full";

const INK = "#1E293B";
const HIGHLIGHT = "#FDE68A";

// Ten-frame: 2 rows x 5 columns of 28 px cells. Two frames with a 24 px gap
// are 304 px wide. They sit to the left, so the 💡 button has the corner.
const CELL = 28;
const COLS = 5;
const FRAME_W = COLS * CELL;
const FRAME_H = 2 * CELL;
const FRAME_Y = 16;
const FRAME_ONE_X = 8;
const FRAME_TWO_X = FRAME_ONE_X + FRAME_W + 24;
const LABEL_Y = FRAME_Y + FRAME_H + 30;

// The empty box, for a lesson or a visual that has no drawing yet.
export function EmptyVisualBox() {
  return <div aria-hidden="true" className={`mx-auto ${BOX_CLASS}`} />;
}

// Small parts that later drawings reuse.

// The centre of cell `i` of a frame whose top-left corner is (x, y), filled
// row by row.
function cellCentre(x: number, y: number, i: number) {
  return {
    cx: x + (i % COLS) * CELL + CELL / 2,
    cy: y + Math.floor(i / COLS) * CELL + CELL / 2,
  };
}

// A filled dot: the first number.
function Dot({ cx, cy }: { cx: number; cy: number }) {
  return <circle cx={cx} cy={cy} r={11} fill={INK} />;
}

// A ring with a 4 px stroke: the second number. Highlighted rings are yellow.
function Ring({ cx, cy, highlight = false }: { cx: number; cy: number; highlight?: boolean }) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={10}
      fill={highlight ? HIGHLIGHT : "none"}
      stroke={INK}
      strokeWidth={4}
    />
  );
}

// A crossed-out dot: a ring with a diagonal line through it, never a faded
// dot, so the state does not rely on color (03, section 3.7).
function CrossedDot({ cx, cy, highlight = false }: { cx: number; cy: number; highlight?: boolean }) {
  return (
    <g>
      <Ring cx={cx} cy={cy} highlight={highlight} />
      <line
        x1={cx - 11}
        y1={cy + 11}
        x2={cx + 11}
        y2={cy - 11}
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </g>
  );
}

// An empty ten-frame: 2 rows x 5 columns.
function Frame({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={INK} strokeWidth={2} fill="white">
      <rect x={x} y={y} width={FRAME_W} height={FRAME_H} rx={4} />
      <line x1={x} y1={y + CELL} x2={x + FRAME_W} y2={y + CELL} />
      {[1, 2, 3, 4].map((c) => (
        <line key={c} x1={x + c * CELL} y1={y} x2={x + c * CELL} y2={y + FRAME_H} />
      ))}
    </g>
  );
}

// A label under a frame, centred on x.
function Label({ x, text }: { x: number; text: string }) {
  return (
    <text
      x={x}
      y={LABEL_Y}
      textAnchor="middle"
      fontSize={24}
      fontWeight={700}
      fill={INK}
    >
      {text}
    </text>
  );
}

// One drawing per lesson: what to draw and how to describe it, at each level.
interface Drawing {
  draw: (s: StrategySteps, level: VisualLevel) => ReactNode;
  describe: (s: StrategySteps, level: VisualLevel) => string;
}

const indices = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => from + i);

const DRAWINGS: Partial<Record<LessonId, Drawing>> = {
  // L2, 8 + 6. Level 0: 8 dots in frame 1 and 6 rings in frame 2. Level 1: the
  // 2 rings that fill frame 1 are highlighted, and frame 2 keeps the 4 left.
  // Level 2: the labels "10" and "4".
  L2: {
    draw: (s, level) => {
      const b = s.stepOne + s.stepTwo;
      const inSecond = level === 0 ? b : s.stepTwo;
      return (
        <>
          <Frame x={FRAME_ONE_X} y={FRAME_Y} />
          <Frame x={FRAME_TWO_X} y={FRAME_Y} />
          {indices(0, s.first).map((i) => (
            <Dot key={`d${i}`} {...cellCentre(FRAME_ONE_X, FRAME_Y, i)} />
          ))}
          {level >= 1 &&
            indices(s.first, s.stepOne).map((i) => (
              <Ring key={`h${i}`} highlight {...cellCentre(FRAME_ONE_X, FRAME_Y, i)} />
            ))}
          {indices(0, inSecond).map((i) => (
            <Ring key={`r${i}`} {...cellCentre(FRAME_TWO_X, FRAME_Y, i)} />
          ))}
          {level === 2 && (
            <>
              <Label x={FRAME_ONE_X + FRAME_W / 2} text={String(s.trail[0])} />
              <Label x={FRAME_TWO_X + FRAME_W / 2} text={String(s.stepTwo)} />
            </>
          )}
        </>
      );
    },
    describe: (s, level) => {
      const b = s.stepOne + s.stepTwo;
      if (level === 0) return `${s.first} dots and ${b} rings`;
      const base =
        `${s.first} dots and ${s.stepOne} highlighted rings fill the first frame, ` +
        `${s.stepTwo} rings are left in the second`;
      return level === 1 ? base : `${base}. Labels ${s.trail[0]} and ${s.stepTwo}`;
    },
  },
  // L3, 13 − 4. Level 0: 10 dots in frame 1 and 3 dots in frame 2. Level 1:
  // the 3 dots in frame 2 are crossed out, highlighted. Level 2: 1 more dot is
  // crossed out at the end of frame 1. Each label sits under its frame and
  // carries its step number, because the strategy runs right to left:
  // "① take 3" under frame 2, "② take 1" under frame 1. The 9 dots left stay
  // plain. 💡 is hidden at level 2, so the right label may use its corner.
  L3: {
    draw: (s, level) => {
      const ten = s.trail[0];
      const keptInFirst = level === 2 ? ten - s.stepTwo : ten;
      return (
        <>
          <Frame x={FRAME_ONE_X} y={FRAME_Y} />
          <Frame x={FRAME_TWO_X} y={FRAME_Y} />
          {indices(0, keptInFirst).map((i) => (
            <Dot key={`d${i}`} {...cellCentre(FRAME_ONE_X, FRAME_Y, i)} />
          ))}
          {level === 2 &&
            indices(keptInFirst, s.stepTwo).map((i) => (
              <CrossedDot key={`x${i}`} highlight {...cellCentre(FRAME_ONE_X, FRAME_Y, i)} />
            ))}
          {indices(0, s.stepOne).map((i) =>
            level === 0 ? (
              <Dot key={`e${i}`} {...cellCentre(FRAME_TWO_X, FRAME_Y, i)} />
            ) : (
              <CrossedDot key={`e${i}`} highlight {...cellCentre(FRAME_TWO_X, FRAME_Y, i)} />
            ),
          )}
          {level === 2 && (
            <>
              <Label x={FRAME_ONE_X + FRAME_W / 2} text={`② take ${s.stepTwo}`} />
              <Label x={FRAME_TWO_X + FRAME_W / 2} text={`① take ${s.stepOne}`} />
            </>
          )}
        </>
      );
    },
    describe: (s, level) => {
      const ten = s.trail[0];
      const start = `${ten} dots and ${s.stepOne} dots`;
      if (level === 0) return start;
      const base = `${start}, the ${s.stepOne} in the second frame are crossed out`;
      if (level === 1) return base;
      // Spoken as "Step 1" and "Step 2": a screen reader may read ① as
      // "circled digit one".
      return (
        `${base}, then ${s.stepTwo} more in the first frame, ` +
        `${ten - s.stepTwo} are left. Step 1, take ${s.stepOne}. Step 2, take ${s.stepTwo}`
      );
    },
  },
};

interface Props {
  problem: Problem;
  level: VisualLevel;
}

export default function DotGrid({ problem, level }: Props) {
  const drawing = DRAWINGS[problem.lessonId];
  if (!drawing) return <EmptyVisualBox />;
  const steps = strategySteps(problem);
  return (
    <svg
      role="img"
      aria-label={drawing.describe(steps, level)}
      viewBox={`0 0 ${BOX_W} ${BOX_H}`}
      className={`mx-auto block ${BOX_CLASS}`}
    >
      {drawing.draw(steps, level)}
    </svg>
  );
}
