# 5b. LLD: functions, events and storage

Every function in 5b.1 and 5b.2 is pure: same inputs, same output, no clock, no `Math.random()`, no storage.

## 5b.1 `src/lib/math/`

```ts
// rng.ts
export function createRng(seed: number): Rng;
// mulberry32. The same seed always gives the same sequence.

// lessons.ts
export const LESSON_ORDER: readonly LessonId[];        // ["L1", "L2", "L3"]
export const PLAYABLE_LESSONS: readonly LessonId[];
// The lessons whose visual is built, in LESSON_ORDER order. Starts as ["L2"].
// Tasks in 06 extend it. Home shows a card only for these lessons.
export const LESSONS: Record<LessonId, Lesson>;
export function isLessonId(value: string): value is LessonId;

// mistakes.ts
export const MISTAKES: Record<MistakeId, Mistake>;
export function applyMistake(mistakeId: MistakeId, p: Problem): number;
// Returns Pip's wrong answer. Throws if the mistake is not "stuck"
// and does not belong to p.lessonId.

// problems.ts
export function correctAnswer(p: Problem): number;
// L1, L2: a + b.  L3: a − b.
export function allProblems(lessonId: LessonId): Problem[];
// The raw space from 03, section 3.2, in a fixed order (a ascending, then b).
export function isUsable(p: Problem): boolean;
// False if any of the lesson's mistakes or "stuck" gives the correct
// answer, a negative number, or the same answer as another of them.
export function usableProblems(lessonId: LessonId): Problem[];
// allProblems filtered by isUsable. Sizes: L1 24, L2 18, L3 36.
export function checkAnswer(p: Problem, value: number): boolean;
// value === correctAnswer(p)

// strategy.ts
export interface StrategySteps {
  first: number;       // L1: the bigger number.  L2: a.  L3: a.
  stepOne: number;     // L1: the smaller number. L2: 10 − a.  L3: a − 10.
  stepTwo: number;     // L1: 0.  L2: b − (10 − a).  L3: b − (a − 10).
  trail: number[];     // L1: each landing, e.g. [7, 8, 9].  L2, L3: [10].
}
export function strategySteps(p: Problem): StrategySteps;
// The visuals and the line validators both read the strategy from here.
```

**Keep per-lesson logic in tables keyed by id.** `LESSONS` is a `Record<LessonId, Lesson>` and `MISTAKES` a `Record<MistakeId, Mistake>`. Do the same inside each file: the problem space and the strategy steps and detail per `LessonId`, the arithmetic per `Op`, the mistake detail and the fallback lines per `LessonMistakeId`, the symbol in `Equation.tsx` per `Op`, and the drawing in `StrategyVisual.tsx` per `VisualKind`. Do not write `if` or `switch` on a lesson id or an operator. When an id is added to `LESSON_IDS` or `LESSON_MISTAKE_IDS`, the compiler then names every table that lacks it. A test file confirmed this for two such records under TypeScript 5.9.3 **[checked]**.

## 5b.2 `src/lib/engine/`

```ts
// derive.ts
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
export function deriveItems(events: readonly GameEvent[]): ItemRecord[];
// One record per item_shown event, in log order. Outcome and credit follow
// 03, section 3.5. A fix counts if tries[0] or tries[1] is the correct answer.
export function finishedRoundIds(events: readonly GameEvent[]): Set<string>;
// Ids of rounds that have a round_done event.

// weights.ts
export const WINDOW_SIZE = 6;
export const MAX_BOOST = 3;
export function missWindow(mistakeId: LessonMistakeId,
                           events: readonly GameEvent[]): ItemRecord[];
// The 6 most recent records with this mistake and a non-null verdict.
export function mistakeWeight(mistakeId: LessonMistakeId,
                              events: readonly GameEvent[]): number;
// 1 + min(3, misses in missWindow). Result is 1, 2, 3 or 4.

// planRound.ts
export const ROUND_SIZE = 10;
export function isTutorial(events: readonly GameEvent[]): boolean;
// True when the log holds no verdict event, in any lesson.
export function planRound(lessonId: LessonId,
                          events: readonly GameEvent[],
                          rng: Rng): PlannedItem[];
// Follows the four planning steps in 03, section 3.4. Always returns 10 items.

// mastery.ts
export const MASTERY_CREDIT = 8;
export const MASTERY_CATCHES = 2;
export interface RoundSummary {
  roundId: string;
  credit: number;                                   // 0–10
  catches: Partial<Record<LessonMistakeId, number>>; // credited catches
  mastered: boolean;
}
export function summarizeRound(lessonId: LessonId,
                               records: readonly ItemRecord[]): RoundSummary;
export interface MasteryState {
  mastered: boolean;          // true if any finished round was mastered
  bestCredit: number | null;  // null if no round is finished
  roundsFinished: number;
}
export function computeMastery(lessonId: LessonId,
                               events: readonly GameEvent[]): MasteryState;

// stats.ts
export interface MistakeStats {
  mistakeId: LessonMistakeId;
  label: string;
  shown: number;      // items with this mistake and a verdict
  fixed: number;      // credited catches
  missed: number;     // misses
  mayShare: boolean;  // 2 or more misses in missWindow
}
export interface LessonStats {
  lessonId: LessonId;
  name: string;
  mastery: MasteryState;
  mistakes: MistakeStats[];   // one per lesson mistake, in the lesson's order
  rightShown: number;   // items where Pip was right, with a verdict
  falseAlarms: number;
}
export function computeStats(events: readonly GameEvent[]): LessonStats[];
// One entry per lesson with at least one verdict, in LESSON_ORDER.
// Counts cover all rounds, finished or not.
```

## 5b.3 Events (`src/lib/engine/events.ts`)

The Zod schema is the source of truth. The TypeScript type is inferred from it.

```ts
import { z } from "zod";

import { LESSON_IDS, LESSON_MISTAKE_IDS } from "@/lib/math/types";

export const LessonIdSchema = z.enum(LESSON_IDS);

export const LessonMistakeIdSchema = z.enum(LESSON_MISTAKE_IDS);
export const MistakeIdSchema = z.enum([...LESSON_MISTAKE_IDS, "stuck"]);
// All three derive from the lists in types.ts, so an id is added in one place.
// This snippet compiles in strict mode with Zod 4.6.7 and TypeScript 5.9.3 [checked].
const ProblemSchema = z.object({
  lessonId: LessonIdSchema,
  a: z.number().int().min(1).max(18),
  b: z.number().int().min(1).max(9),
});
const Base = { t: z.number().int().nonnegative(), roundId: z.string().min(1) };
const Item = { ...Base, index: z.number().int().min(0).max(9) };

export const GameEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("round_started"), ...Base,
             lessonId: LessonIdSchema,
             seed: z.number().int(), tutorial: z.boolean() }),
  z.object({ type: z.literal("item_shown"), ...Item,
             problem: ProblemSchema,
             mistakeId: MistakeIdSchema.nullable(),
             shownAnswer: z.number().int().min(0).max(199) }),
  z.object({ type: z.literal("verdict"), ...Item,
             verdict: z.enum(["yes", "oops"]),
             ms: z.number().int().nonnegative() }),   // from item_shown to the tap
  z.object({ type: z.literal("help_used"), ...Item,
             level: z.union([z.literal(1), z.literal(2)]) }),
  z.object({ type: z.literal("fix_try"), ...Item,
             value: z.number().int().min(0).max(99) }),
  z.object({ type: z.literal("item_done"), ...Item }),
  z.object({ type: z.literal("round_done"), ...Base }),
]);
export type GameEvent = z.infer<typeof GameEventSchema>;

type DistributiveOmit<T, K extends PropertyKey> =
  T extends unknown ? Omit<T, K> : never;
export type NewEvent = DistributiveOmit<GameEvent, "t">;  // the hook adds t
```

| Event | Written when |
|---|---|
| `round_started` | A round is planned, before item 1 is shown |
| `item_shown` | Pip's answer appears, after the 600 ms pause |
| `verdict` | The child taps Yes! or Oops! |
| `help_used` | The child taps 💡. Not written when a wrong try raises the level. |
| `fix_try` | The child taps ✓ on the number pad |
| `item_done` | The feedback phase opens |
| `round_done` | `item_done` is written for item 10 |

Rules:

- Events are only appended. Nothing is edited or deleted, except by "Reset progress" and the size cap in 5b.5.
- `fix_try` does not store whether the value was right. `deriveItems` works that out, so a later rule change cannot disagree with the log.
- `t` and `roundId` are created in the UI: `t = Date.now()` and `roundId = "r" + t`. The engine never reads the clock.
- The seed for a round is the `?seed=` number plus the count of rounds started on this page visit. With no `?seed=`, it is `Date.now() % 1_000_000`.

## 5b.4 Derived state

There is no stored game state and no reducer over events. Everything is a pure function of the event array, recomputed with `useMemo` when the array changes:

| Needed by | Computed with |
|---|---|
| Home: bar and ⭐ per lesson | `computeMastery(lessonId, events)` |
| Home: "Start here" badge | The first lesson in `PLAYABLE_LESSONS` whose `mastered` is false |
| Play: the round plan | `planRound(lessonId, events, createRng(seed))`, once per round |
| Round end | `summarizeRound(lessonId, records of this round)` |
| Grown-ups | `computeStats(events)` |

The only state that is not derived is the **phase of the current item**, which lives in `PlayScreen` (see `05d`). It is lost on reload by design: an unfinished round is not resumed.

Each of these functions is a single pass over the event array, which is capped at 5000 events (see 5b.5).

## 5b.5 Storage (`src/lib/storage/`)

Two `localStorage` keys. Both values are JSON.

| Key | Value |
|---|---|
| `oopspip:state` | `{ version: 1, events: GameEvent[], settings: { readAloud: boolean } }` |
| `oopspip:lines` | `{ version: 1, promptVersion: number, entries: { key: string, text: string }[] }` |

- `settings.readAloud` defaults to `true`.
- `entries` is ordered oldest first and capped at 300. A new entry is added at the end; when the cap is passed, the first entry is removed.
- `events` is capped at **5000** (about 125 rounds). When the cap is passed, the oldest whole round is removed until the count fits. A lesson mastered only in a removed round loses its ⭐. This is accepted for the prototype.

```ts
// storage.ts
export const STATE_KEY = "oopspip:state";
export const LINES_KEY = "oopspip:lines";
export const CURRENT_VERSION = 1;
export interface StoredState {
  version: 1; events: GameEvent[]; settings: { readAloud: boolean };
}
export function emptyState(): StoredState;
export function loadState(): StoredState;
// Reads STATE_KEY, runs migrate(), returns emptyState() on any error.
export function saveState(state: StoredState): boolean;
// Returns false if localStorage throws (blocked or full). Never throws.
export const MAX_EVENTS = 5000;
export function capEvents(events: GameEvent[]): GameEvent[];
// While there are more than MAX_EVENTS, removes every event of the oldest
// roundId. Called by saveState before writing.
export const MAX_CACHED_LINES = 300;
export function readCachedLine(key: string): string | null;
// Reads LINES_KEY. Returns null on any error or a promptVersion mismatch.
export function writeCachedLine(key: string, text: string): void;
// Appends, drops the oldest entry past MAX_CACHED_LINES. Never throws.

// migrate.ts
export function migrate(raw: unknown): StoredState;
```

**How `migrate` works**

1. If `raw` is not an object with a numeric `version`, return `emptyState()`.
2. While `version < CURRENT_VERSION`, run `MIGRATIONS[version](data)`, which returns the data in the next version's shape.
3. If `version > CURRENT_VERSION` (data from a newer build), return `emptyState()`.
4. Validate the result with `StoredStateSchema`. Events that fail `GameEventSchema` are dropped one by one; the rest are kept. If the envelope itself fails, return `emptyState()`.

`MIGRATIONS` is an empty object in version 1. To ship version 2: add `MIGRATIONS[1]`, set `CURRENT_VERSION = 2`, and add a test that feeds a saved version 1 value through `migrate`.

**The hook (`src/hooks/useEventLog.ts`)**

```ts
export function useEventLog(): {
  ready: boolean;              // false until localStorage has been read
  events: GameEvent[];
  settings: { readAloud: boolean };
  append: (event: NewEvent) => void;   // adds t, updates state, saves
  setReadAloud: (on: boolean) => void;
  clear: () => void;                   // erases events, keeps settings
};
```

- `localStorage` is read inside `useEffect`, never during render, so the server-rendered page and the first client render match. Screens show Pip alone, with no cards or items, until `ready` is true.
- If `saveState` returns false, the hook keeps working from memory for the rest of the visit.
