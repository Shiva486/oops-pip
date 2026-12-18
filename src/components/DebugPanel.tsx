import { LESSONS } from "@/lib/math/lessons";
import type { PlannedItem } from "@/lib/math/types";

// Matches LineSource in lib/lines/resolve.ts (05c, section 5c.5), which arrives in H8.
type LineSource = "fixed" | "pack" | "cache" | "llm" | "fallback";

interface Props {
  seed: number;
  plan: PlannedItem[];
  index: number;
  weights: Record<string, number>;
  lineSource: LineSource | null;
}

// A fixed box at the bottom of the page, in 14 px monospace.
export default function DebugPanel({ seed, plan, index, weights, lineSource }: Props) {
  return (
    <aside
      aria-label="Debug panel"
      className="fixed inset-x-0 bottom-0 mx-auto max-h-[60vh] w-full max-w-[480px] overflow-auto border-t-2 border-[var(--ink)] bg-white p-2 font-mono text-[14px] leading-tight"
    >
      <div>seed {seed}</div>
      <div>
        weights{" "}
        {Object.entries(weights)
          .map(([id, w]) => `${id}=${w}`)
          .join(" ")}
      </div>
      <div>line source {lineSource ?? "-"}</div>
      <div>plan ({plan.length} items)</div>
      <ol className="m-0 list-none p-0">
        {plan.map((item) => (
          <li key={item.index} className={item.index === index ? "font-bold" : undefined}>
            {item.index === index ? ">" : " "}
            {item.index + 1}. {item.problem.a}
            {LESSONS[item.problem.lessonId].op}
            {item.problem.b} → {item.shownAnswer} {item.mistakeId ?? "right"}
          </li>
        ))}
      </ol>
    </aside>
  );
}
