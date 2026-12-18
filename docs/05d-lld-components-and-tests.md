# 5d. LLD: components and tests

## 5d.1 Pages

| File | Kind | Does |
|---|---|---|
| `src/app/layout.tsx` | Server | `<html lang="en">`, the page background `#FFFBEB`, the font stack, the 480 px centred column. Title "Oops, Pip!". Viewport `width=device-width, initial-scale=1`. |
| `src/app/page.tsx` | Client | Home. |
| `src/app/play/[lessonId]/page.tsx` | Server | Awaits `params` and `searchParams`, which are both Promises in this Next version **[checked]**. Calls `notFound()` if `isLessonId` fails or the lesson is not in `PLAYABLE_LESSONS`. Renders `<PlayScreen lessonId flags />`. |
| `src/app/grownups/page.tsx` | Client | Grown-ups. |

Flags (`src/lib/flags.ts`):

```ts
export interface ResolveFlags { llm: boolean; pack: boolean; }
export interface PlayFlags extends ResolveFlags {
  seed: number | null;   // ?seed=42 gives 42. Anything but 1–9 digits gives null
  debug: boolean;        // true only for ?debug=1
}
export function parseFlags(
  sp: Record<string, string | string[] | undefined>): PlayFlags;
// llm is false only for ?llm=off. pack is false only for ?pack=off.
```

Flags are read only on the Play page. Home links carry no flags, so a demo with flags opens the Play URL directly, for example `/play/L2?seed=42&debug=1`.

## 5d.2 Component tree

```
Home
├─ Pip (mood "wave")
├─ SpeechBubble
├─ LessonCard, one per lesson in PLAYABLE_LESSONS
├─ locked card (a plain div)
└─ link to /grownups

PlayScreen
├─ top bar: home link, ProgressDots, speaker button
├─ Pip
├─ SpeechBubble
├─ Equation
├─ StrategyVisual
│  ├─ NumberLine        (L1)
│  └─ DotGrid           (L2, L3)
├─ VerdictButtons       (phases "thinking" and "verdict")
├─ NumberPad            (phase "fix")
├─ Next button          (phase "feedback")
├─ RoundEnd             (phase "roundEnd"; replaces everything below the top bar)
└─ DebugPanel           (only when flags.debug)

Grown-ups
├─ read-aloud switch
├─ one stats block per LessonStats
└─ reset button with its confirm step
```

## 5d.3 Props

```ts
type PipMood = "wave" | "thinking" | "idle" | "surprised" | "curious"
             | "encouraging" | "happy" | "glowing";

Pip:            { mood: PipMood; size?: number }          // px, default 72
SpeechBubble:   { text: string | null }                   // null shows three dots
Equation:       { problem: Problem; right: string;
                  variant: "pip" | "input" | "correct" }
VerdictButtons: { disabled: boolean; onVerdict: (v: Verdict) => void }
NumberPad:      { value: string; onChange: (value: string) => void;
                  onSubmit: () => void }
ProgressDots:   { total: number; current: number }        // current is 0-based
LessonCard:     { lesson: Lesson; mastery: MasteryState; startHere: boolean }
RoundEnd:       { lesson: Lesson; summary: RoundSummary; onPlayAgain: () => void }
StrategyVisual: { problem: Problem; level: VisualLevel }
DotGrid:        { problem: Problem; level: VisualLevel }
NumberLine:     { problem: Problem; level: VisualLevel }
DebugPanel:     { seed: number; plan: PlannedItem[]; index: number;
                  weights: Record<string, number>; lineSource: LineSource | null }
PlayScreen:     { lessonId: LessonId; flags: PlayFlags }
```

| Component | Rule |
|---|---|
| `Equation` | Shows `a op b = right`. `right` is Pip's answer (`pip`), the digits typed so far, possibly none (`input`), or the correct answer followed by ✓ (`correct`). Maps `"-"` to `−`. |
| `NumberPad` | `value` holds 0 to 2 digits. A third digit is ignored. A leading 0 is replaced by the next digit. ✓ is disabled when `value` is empty. Listens for digit keys, Backspace and Enter on `window` while mounted. |
| `ProgressDots` | Dots before `current` are filled. The dot at `current` has a ring. |
| `LessonCard` | A `next/link` to `/play/{lesson.id}`. Shows the bar only when `mastery.bestCredit` is not null. |
| `StrategyVisual` | Picks the component from `LESSONS[lessonId].visual`. All geometry comes from `strategySteps(problem)`. |
| `DebugPanel` | A fixed box at the bottom of the page in 14 px monospace. Lists the seed, the 10 planned items (`8+6 → 10 forgotLeftover`), the weight of each lesson mistake (recomputed from the current events on every render) and the source of the last line. |

**Pip drawing** (`Pip.tsx`: one inline SVG with `viewBox="0 0 100 100"`, plain shapes only, no image file)

| Part | Shape |
|---|---|
| Antenna | A line from (50, 18) to (50, 10), and a circle of radius 5 at (50, 7) filled `#FDE68A` |
| Head | A rounded rectangle at (18, 18), 64 wide and 44 high, corner radius 14, filled `#BFDBFE` |
| Eyes | Two circles of radius 6 at (38, 38) and (62, 38), filled `#1E293B` |
| Mouth | A curve centred on (50, 52) |
| Body | A rounded rectangle at (30, 66), 40 wide and 26 high, corner radius 8, filled `#BFDBFE` |
| Arms | One line from each side of the body, pointing down |

Every outline is `#1E293B`, 4 px wide, with round ends.

| Mood | Eyes | Mouth | Extra |
|---|---|---|---|
| `idle` | Round | Small smile | The `bob` animation |
| `wave` | Round | Wide smile | Right arm points up |
| `thinking` | Moved up 3 px | Straight line | The antenna circle blinks |
| `surprised` | Radius 8 | Small circle | Left arm touches the head |
| `curious` | Round | Small smile | The head is turned 8 degrees |
| `encouraging` | Round | Wide smile | Both arms point up |
| `happy` | Two upward arcs | Wide smile | Pip moves up 6 px once |
| `glowing` | Two upward arcs | Wide smile | A ⭐ on the body and a `#FDE68A` ring around Pip |

## 5d.4 The Play state machine (`PlayScreen.tsx`)

The phase of the current item is ordinary React state. It is not stored and not derived.

```ts
type Phase = "thinking" | "verdict" | "fix" | "feedback" | "roundEnd";
interface PlayState {
  roundId: string;
  seed: number;
  plan: PlannedItem[];
  index: number;             // 0–9
  phase: Phase;
  verdict: Verdict | null;
  wrongTries: 0 | 1 | 2;
  level: VisualLevel;
  input: string;             // digits typed so far
}
```

| From | Trigger | Events appended | To | State changes |
|---|---|---|---|---|
| — | Page opens and the log is `ready` | `round_started` | thinking | New `roundId`, `seed` and `plan`; `index` 0 |
| thinking | 600 ms timer | `item_shown` | verdict | — |
| verdict | Yes! or Oops!, and Pip is right | `verdict`, `item_done` | feedback | `level` 2 |
| verdict | Oops!, and Pip is wrong (catch) | `verdict` | fix | `level` 0 |
| verdict | Yes!, and Pip is wrong (miss) | `verdict` | fix | `level` 1 |
| fix | 💡, while `level` is below 2 | `help_used` | fix | `level` + 1 |
| fix | ✓ with the correct answer | `fix_try`, `item_done` | feedback | `level` 2 |
| fix | ✓ with a wrong answer, first time | `fix_try` | fix | `wrongTries` 1; `level` + 1, at most 2; `input` cleared |
| fix | ✓ with a wrong answer, second time | `fix_try`, `item_done` | feedback | `wrongTries` 2; `level` 2 |
| feedback | Next, `index` below 9 | — | thinking | `index` + 1; `verdict`, `wrongTries`, `input` and `level` reset |
| feedback | Next, `index` is 9 | — | roundEnd | — |
| roundEnd | Play again | `round_started` | thinking | As for the first row |

- Whenever `item_done` is appended for `index` 9, `round_done` is appended straight after it.
- 💡 is shown only in the fix phase and is hidden once `level` is 2.
- The 600 ms timer is cleared if the screen unmounts.
- React runs effects twice in development. `round_started` must still be written once per round, so guard the starting effect with a `useRef` flag.

**What Pip says and how Pip looks**

| Phase | Case | Bubble | Mood |
|---|---|---|---|
| thinking | — | Three dots | thinking |
| verdict | — | "I think it's {shownAnswer}!" | idle |
| fix | Catch, no wrong try yet | The "oops" line. For `stuck`, `STUCK_LINE`. | surprised |
| fix | Miss, no wrong try yet | "Hmm, let's check together!" | curious |
| fix | After wrong try 1 | "Not yet. Look at the dots!" | encouraging |
| feedback | False alarm | "Let's check with the dots! I got it right this time!" | happy |
| feedback | After wrong try 2 | "Let's do it together!" | encouraging |
| feedback | Every other case | The "aha" line | happy |
| roundEnd | Mastered, or not | "Pip learned the trick!", or "Pip is getting it!" | glowing, or happy |

## 5d.5 Hooks

```ts
// useLine.ts
export function useLine(ctx: LineContext | null, flags: ResolveFlags):
  { text: string | null; source: LineSource | null };

// useSpeech.ts
export function useSpeech(enabled: boolean):
  { supported: boolean; speak: (text: string) => void; cancel: () => void };
```

**`useLine`**

- A null `ctx` gives `{ text: null, source: null }`. `PlayScreen` passes null until the event log is `ready`.
- It runs `lookupLine` first. A hit is returned at once, with no request.
- On a miss it returns `text: null` and starts `resolveLine` in an effect with an `AbortController`. The effect's cleanup aborts the request, so a line for an earlier item is never shown.
- `PlayScreen` calls it twice per item, as soon as the item starts: once for the "oops" line (`ctx` is null when Pip is right or the mistake is `stuck`) and once for the "aha" line. Lines are therefore usually ready before the child taps.

**`useSpeech`**

- `supported` is true when `window.speechSynthesis` exists. It is false during server rendering.
- `speak` does nothing when `enabled` or `supported` is false. Otherwise it calls `speechSynthesis.cancel()`, then speaks one utterance with `lang = "en-US"` and `rate = 0.9`.
- Voice: the first voice whose `lang` starts with `en` and whose `localService` is true. If there is none, the browser's default voice.
- `PlayScreen` calls `speak` in an effect each time the bubble shows a new line. 🔊 calls `speak` with the current line.
- A browser can refuse to speak before the first tap on a page. The first line is then silent. This is accepted.

## 5d.6 Test cases

Tests use Vitest and sit next to the code as `*.test.ts`. Every expected number below was computed by script **[checked]**. "Every usable problem" means a loop over `usableProblems` for every lesson.

**`math/rng.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | `createRng(42)` twice, 20 calls to `next()` each | The two sequences are equal |
| 2 | Seeds 1 and 2, 5 calls each | The sequences differ |
| 3 | `int(1, 6)`, 1000 draws | Every value is 1–6, and each of 1–6 appears |
| 4 | `shuffle([1, 2, 3, 4, 5])` | Same members, and the input array is unchanged |
| 5 | `weighted(["a", "b"], [0, 1])`, 100 draws | Always `"b"` |

**`math/problems.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | `correctAnswer` for L1 6,3, L2 8,6 and L3 13,4 | 9, 14 and 9 |
| 2 | `allProblems` sizes for L1, L2, L3 | 24, 18, 36 |
| 3 | `usableProblems` sizes for L1, L2, L3 | 24, 18, 36 |
| 4 | `isUsable` for L2 5,5 | false, because `forgotLeftover` gives 10, the correct answer |
| 5 | Every usable problem: each of the lesson's mistakes, and `stuck` | The answers all differ from each other and from the correct answer, and none is negative |
| 6 | L1 | Contains both 6,3 and 3,6. No problem has a = b. Every sum is 10 or less. |
| 7 | L2 | Every problem has a ≥ b and a + b ≥ 11 |
| 8 | L3 | Every correct answer is 2–9 |
| 9 | `checkAnswer` for L2 8,6 with 14, then with 10 | true, then false |

**`math/mistakes.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | `countStart` and `countExtra` on L1 6,3 | 8 and 10 |
| 2 | `forgotLeftover` and `addedWhole` on L2 8,6 | 10 and 16 |
| 3 | `smallerFromBigger` and `stoppedAtTen` on L3 13,4 | 11 and 10 |
| 4 | `stuck` on L1 6,3, L2 7,5 and L3 13,4 | 63, 75 and 134 |
| 5 | `applyMistake("forgotLeftover", L1 6,3)` | Throws |
| 6 | Largest answer any mistake gives on any usable problem | 189 (`stuck` on L3 18,9) |

**`math/strategy.test.ts`**

| # | Case | Expect `first`, `stepOne`, `stepTwo`, `trail` |
|---|---|---|
| 1 | L1 6,3, and L1 3,6 | 6, 3, 0, [7, 8, 9] for both |
| 2 | L2 8,6 | 8, 2, 4, [10] |
| 3 | L3 13,4 | 13, 3, 1, [10] |
| 4 | Every usable L2 and L3 problem | `stepOne` ≥ 1 and `stepTwo` ≥ 1 |

**`engine/derive.test.ts`** (each case builds a small event array by hand)

| # | Events for one item | Expect |
|---|---|---|
| 1 | Pip right, verdict yes, `item_done` | outcome `accept`, credit 1, done true |
| 2 | Pip wrong, verdict oops, one correct `fix_try` | outcome `catch`, credit 1 |
| 3 | Pip wrong, verdict oops, a wrong then a correct `fix_try` | credit 1, `tries` has 2 values |
| 4 | Pip wrong, verdict oops, two wrong `fix_try` | outcome `catch`, credit 0 |
| 5 | Pip wrong, verdict yes, one correct `fix_try` | outcome `miss`, credit 0 |
| 6 | Pip right, verdict oops | outcome `falseAlarm`, credit 0 |
| 7 | Case 2 with two `help_used` events | `helpTaps` 2, credit 1 |
| 8 | `item_shown` only | verdict null, outcome null, done false, credit 0 |
| 9 | Two rounds that both have index 0 | 2 records, one per `roundId` |

**`engine/weights.test.ts`**

| # | Case | Expect `mistakeWeight` |
|---|---|---|
| 1 | Empty log | 1 |
| 2 | 1, 2, 3 and then 5 misses on the mistake | 2, 3, 4 and 4 |
| 3 | 1 miss, then 6 catches of the same mistake | 1 |
| 4 | 3 misses on the lesson's other mistake | 1 |
| 5 | 3 items with this mistake and no verdict | 1 |

**`engine/planRound.test.ts`** (cases 1–6 loop over seeds 1–200 and every lesson)

| # | Case | Expect |
|---|---|---|
| 1 | Any log | 10 items with `index` 0–9. No problem appears twice. |
| 2 | Any log | `shownAnswer` is `applyMistake` when `mistakeId` is set, otherwise `correctAnswer` |
| 3 | Any log | No more than 3 items in a row with the same truth |
| 4 | Empty log | Item 0 is `stuck`. Wrong items total from `1 + 2N` to `max(6, 1 + 2N)`, which is 5 or 6 today. Each lesson mistake appears at least twice. |
| 5 | Log with one verdict and no miss | No `stuck`. Wrong items total from `2N` to `max(6, 2N)`, which is 4, 5 or 6 today. Each lesson mistake appears at least twice. |
| 6 | Log with 1 miss on a mistake | Wrong items total exactly `max(6, 2N)`, which is 6 today |
| 9 | Every lesson | `mistakeIds` has 2 or 3 entries, all different |

In cases 4–6, `N` is `LESSONS[lessonId].mistakeIds.length`. Write the tests with `N`, not with the number 2.
| 7 | Same seed and same log, twice | The two plans are deeply equal |
| 8 | Log with 3 misses on one mistake, seeds 1–2000, lesson L2 | Mean count of that mistake per round is between 3.5 and 3.7 |

**`engine/mastery.test.ts`** (build every log in lesson `L2`, here and in the stats tests, so a mistake added to another lesson does not change them)

| # | Case | Expect |
|---|---|---|
| 1 | Finished round: 4 accepts, 2 + 2 credited catches, 2 misses | credit 8, mastered true |
| 2 | Finished round: 5 accepts, 3 + 1 credited catches | credit 9, mastered false |
| 3 | Finished round: credit 7 with 2 + 2 credited catches | mastered false |
| 4 | Tutorial round: `stuck` caught and fixed, 4 accepts, 2 + 1 catches | credit 8, mastered false |
| 5 | The round of case 1 without `round_done` | `roundsFinished` 0, `bestCredit` null, mastered false |
| 6 | Case 1, then a finished round with credit 3 | mastered true, `bestCredit` 8, `roundsFinished` 2 |

**`engine/stats.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | Empty log | `[]` |
| 2 | L2 log: `forgotLeftover` shown 3 times with 1 credited catch and 2 misses | shown 3, fixed 1, missed 2, `mayShare` true |
| 3 | Same log with 1 miss instead of 2 | `mayShare` false |
| 4 | L2 log: Pip right 4 times, 1 false alarm among them | `rightShown` 4, `falseAlarms` 1 |
| 5 | Log with L3 events first, then L2 events | Result order is L2, then L3 |

**`lines/validate.test.ts`** (context A is "oops", L2 8+6, `forgotLeftover`; context B is "aha", L2 8+6)

| # | Case | Expect |
|---|---|---|
| 1 | `allowedNumbers(A)`, sorted | 1, 2, 4, 6, 8, 10 |
| 2 | `allowedNumbers(B)`, sorted | 1, 2, 4, 6, 8, 10, 14 |
| 3 | A: "Oops! I made 10 and forgot the rest!" | ok |
| 4 | A: "Oops! It should be 14." | rule `numbers` |
| 5 | A: "Oops! It should be fourteen." | rule `numbers` |
| 6 | A: "Oops! I forgot one more!" | ok ("one" is ignored) |
| 7 | A: "Oops! I got thirty!" | rule `numbers` |
| 8 | A: "Oops! That was a bad idea!" | rule `banned` |
| 9 | A: "Oops! I am so badly lost!" | ok (banned words match whole words only) |
| 10 | A: a line of 13 words | rule `words` |
| 11 | A: a line of 81 characters with 12 words or fewer | rule `length` |
| 12 | A: "Oops! 8 + 6 is 10" | rule `characters` |
| 13 | A: "Oops! Look 😀" | rule `characters` |
| 14 | A: "  Oops!   I made   10! " | ok, and `text` is "Oops! I made 10!" |
| 15 | B: "8 and 2 make 10. Then 4 more makes 14!" | ok |
| 16 | B: "8 and 6 make 15!" | rule `numbers` |
| 17 | Every usable problem and every fallback line | ok |
| 18 | `parseLineReply('{"text":"Oops! I made 10!"}', A)` | ok |
| 19 | `parseLineReply('Here you go: {"text":"Oops! I made 10!"} Thanks', A)` | ok |
| 20 | `parseLineReply("not json", A)` and `parseLineReply('{"hint":"x"}', A)` | reason `bad_shape` for both |
| 21 | `parseLineReply('{"text":"It is 14!"}', A)` | reason `rejected` |

**`lines/keys.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | `lineKey` for context A, and for context B | `oops\|L2\|forgotLeftover\|8\|6`, and `aha\|L2\|-\|8\|6` (five parts joined by the `\|` character) |
| 2 | `isValidContext`: "oops", L2 8+6, `countStart` | false (mistake from another lesson) |
| 3 | `isValidContext`: "oops", L2 2+2, `forgotLeftover` | false (problem outside the lesson) |
| 4 | `isValidContext`: "oops" with a null mistake; "aha" with a mistake | false for both |
| 5 | `isValidContext`: "oops", L3 13,4, `smallerFromBigger` | true |

**`lines/prompts.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | `buildLineUserPrompt(A)` | Contains "8 + 6", "Pip answered 10" and "1, 2, 4, 6, 8, 10". Does not contain "14". |
| 2 | `buildLineUserPrompt(B)` | Contains "The right answer is 14" and "8 and 2 make 10, then 4 more makes 14" |
| 3 | `buildLineRequest(A, "m")` | `model` is "m"; `max_tokens` is 60; `reasoning.effort` is "none"; `provider.require_parameters` is true; there is no `temperature` key |
| 4 | `mistakeDetail` for every usable problem and lesson mistake | Does not contain "NaN", "undefined" or a minus sign |

**`storage/migrate.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | `migrate(null)`, `migrate("x")`, `migrate({})` | `emptyState()` each time |
| 2 | A valid version 1 value with 3 events | Returned unchanged |
| 3 | Version 1 with 2 valid events and 1 event of an unknown type | 2 events kept |
| 4 | `{ version: 99, events: [], settings: { readAloud: true } }` | `emptyState()` |
| 5 | Version 1 with `settings` missing | `emptyState()` |
| 6 | `capEvents` on 5010 events in rounds of 30 | 4980 events, and the oldest `roundId` is gone |

**`lib/flags.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | `{}` | seed null, debug false, llm true, pack true |
| 2 | `{ seed: "42", debug: "1", llm: "off", pack: "off" }` | seed 42, debug true, llm false, pack false |
| 3 | `{ seed: "abc" }`, `{ seed: "-1" }`, `{ seed: ["1", "2"] }` | seed null each time |

**`src/secrets.test.ts`**

| # | Case | Expect |
|---|---|---|
| 1 | Read every `.ts` and `.tsx` file under `src/`, except `src/lib/server/` and this test file | None contains the text `OPENROUTER_API_KEY` |
| 2 | Read every file under `src/` | None contains the text `NEXT_PUBLIC_OPENROUTER` |

Groups brings its own test cases when it is added on the call (`07`, section 7.5).

**Not unit-tested:** components, hooks, pages and the two route handlers. They are checked by the manual steps listed for each task in `06`.
