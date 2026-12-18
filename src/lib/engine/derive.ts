import type { GameEvent } from "@/lib/engine/events";
import { correctAnswer } from "@/lib/math/problems";
import type { MistakeId, Outcome, Problem, Verdict } from "@/lib/math/types";

export interface ItemRecord {
  roundId: string;
  index: number;
  problem: Problem;
  mistakeId: MistakeId | null;
  shownAnswer: number;
  correctAnswer: number;
  verdict: Verdict | null;      // null until the child taps
  outcome: Outcome | null;
  tries: number[];              // values typed in the fix phase, in order
  helpTaps: number;             // times 💡 was tapped
  credit: 0 | 1;
  done: boolean;
  msToVerdict: number | null;
}

// Outcome from the verdict and whether Pip was wrong (03, section 3.5).
const OUTCOMES: Record<Verdict, Record<"right" | "wrong", Outcome>> = {
  yes: { right: "accept", wrong: "miss" },
  oops: { right: "falseAlarm", wrong: "catch" },
};

// A fix counts if tries[0] or tries[1] is the correct answer.
function fixed(record: ItemRecord): boolean {
  return record.tries.slice(0, 2).includes(record.correctAnswer);
}

function creditFor(record: ItemRecord): 0 | 1 {
  if (record.outcome === "accept") return 1;
  if (record.outcome === "catch" && fixed(record)) return 1;
  return 0;
}

// One record per item_shown event, in log order. Outcome and credit follow
// 03, section 3.5.
export function deriveItems(events: readonly GameEvent[]): ItemRecord[] {
  const byKey = new Map<string, ItemRecord>();

  for (const event of events) {
    if (event.type === "round_started" || event.type === "round_done") continue;
    const key = `${event.roundId}|${event.index}`;

    if (event.type === "item_shown") {
      if (byKey.has(key)) continue;
      byKey.set(key, {
        roundId: event.roundId,
        index: event.index,
        problem: event.problem,
        mistakeId: event.mistakeId,
        shownAnswer: event.shownAnswer,
        correctAnswer: correctAnswer(event.problem),
        verdict: null,
        outcome: null,
        tries: [],
        helpTaps: 0,
        credit: 0,
        done: false,
        msToVerdict: null,
      });
      continue;
    }

    const record = byKey.get(key);
    if (!record) continue;

    if (event.type === "verdict") {
      record.verdict = event.verdict;
      record.msToVerdict = event.ms;
      record.outcome = OUTCOMES[event.verdict][record.mistakeId === null ? "right" : "wrong"];
    } else if (event.type === "help_used") {
      record.helpTaps += 1;
    } else if (event.type === "fix_try") {
      record.tries.push(event.value);
    } else if (event.type === "item_done") {
      record.done = true;
    }
    record.credit = creditFor(record);
  }

  return [...byKey.values()];
}

// Ids of rounds that have a round_done event.
export function finishedRoundIds(events: readonly GameEvent[]): Set<string> {
  const ids = new Set<string>();
  for (const event of events) {
    if (event.type === "round_done") ids.add(event.roundId);
  }
  return ids;
}
