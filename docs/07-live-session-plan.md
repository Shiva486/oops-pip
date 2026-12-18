# 7. Live-session plan

**Nothing in this file has been built or tried.** Every minute count is an untested estimate.

## 7.1 Shape of the call (45–60 minutes)

| Minutes | What | Notes |
|---|---|---|
| 0–3 | The learner and the bet | Maya, age 7. "She checks Pip's work, so she is never the one who is wrong." |
| 3–9 | Demo | The script in 7.2 |
| 9–14 | Decisions and trade-offs | What was cut and why (`01`, section 1.4). The limits of the evidence (`03`, section 3.8). |
| 14–36 | X2: Groups, teaching Pip multiplication | The headline extension. Steps 1–3 are the lesson. |
| 36–50 | X1: tutor brief | |
| If time allows | X3: Pip forgets | Only on a 60-minute call |
| Last 5 | What comes next | The transfer check, more lessons, real accounts |

On a 45-minute call, do X2 only and then wrap up. The sections below are numbered X1 to X3, but X2 comes first on the call.

If the interviewers suggest their own extension, do that instead. Section 7.7 lists where common requests fit.

## 7.2 Demo script (6 minutes)

**Before the call**

- Start `npm run dev`. Open Chrome's device view at 360×640.
- Open Grown-ups and tap "Reset progress".
- In DevTools → Application → Local Storage, delete the key `oopspip:lines`. A cached line would otherwise hide the fallback in step 6.
- Close `.env.local` in the editor, and clear any terminal that printed the key. The key must never be on the shared screen.
- Run `e:\Code\check-usage.ps1` once to confirm the key still works.

**Steps**

1. Open `http://localhost:3000`. Tap the "Start here" card. Point out: one tap to the first problem.
2. Item 1 shows a stuck-together answer. Tap Oops! and type the answer. Pip's line is spoken aloud. Say: "That was the tutorial. There is no instruction screen, and she does not need to read."
3. Play three more items: accept a right answer, catch a mistake with help from 💡, and miss one on purpose. Point out: the visual steps up, nothing turns red, and every item ends on the correct answer.
4. Open `/play/L2?seed=42&debug=1`. Show the panel: the round plan, the weights and the line source `pack`. Say: "The same seed and the same history give the same round. That is why the tests are repeatable."
5. Miss the same mistake twice. The panel says which items carry it. Its weight in the panel goes from 1 to 3. Say: "This is the hidden check. She meets that mistake more often, and nothing on her screen says so."
6. Add `&pack=off&llm=off` to the URL. Pip's lines are now the fixed fallback lines, and play is unchanged. Then remove `&llm=off`: lines come from the model, with source `llm` the first time a problem appears and `cache` the next time.
7. Open Grown-ups. Show the counts and the "May share this mistake" flag caused by step 5. Say: "X1 turns this into a note for her tutor."
8. In the terminal, run `npm test` and `npm run eval:lines`. One sentence on each.

## 7.3 Working with the AI tool on the call

For each extension:

1. **Say the goal and the check first.** For example: "The tutor gets three sentences, and the app still works with the model off."
2. **Give the agent the task block** from this file and the section of `05` it names. Ask for the smallest working slice first.
3. **Read the diff before running it.** Say out loud what is accepted, what is edited and what is rejected, and why.
4. **Run `npm test`, then show it in the browser.**

Reject these on sight. Each breaks a fixed decision in `00`, section 0.5:

| The agent proposes | Decision |
|---|---|
| Asking the model whether an answer is correct | D1 |
| Waiting for the model before the child can tap | D2 |
| A `NEXT_PUBLIC_` variable, or the key in a client file | D3 |
| Showing model text that has not passed a validator | D4 |
| A retry loop or a longer timeout | D5 |
| Storing mastery or weights instead of deriving them | D6 |
| A new npm package | D15 |

## 7.4 X1: tutor brief (10–15 minutes)

**Goal:** a grown-up taps "Write tutor brief" and gets 2–3 sentences for the child's tutor. It works with the model off.

**Design:** `05c`, section 5c.7. Give that section to the agent.

**Build in this order.** Each step leaves the app working.

| Step | Change | Minutes |
|---|---|---|
| 1 | New `src/lib/brief/brief.ts`: the schemas, `toBriefRequest`, `briefData`, `fallbackBrief`, `validateBrief`. New `brief.test.ts` with the 5 cases below. | 5 |
| 2 | `src/app/grownups/page.tsx`: a "Write tutor brief" button that shows `fallbackBrief(toBriefRequest(stats))`, computed in the browser. | 2 |
| 3 | New `src/lib/server/generateBrief.ts` and `src/app/api/brief/route.ts`. Add `buildBriefRequest` to `brief.ts`. The button now calls the route and shows the text, with its source in small print. If the call fails or takes more than 3500 ms, it shows the fallback from step 2. | 6 |

Validation is written in step 1, before any model text can reach the screen in step 3.

**Tests** (`src/lib/brief/brief.test.ts`). The sample is one lesson: Make ten, 3 rounds finished, best 9, mastered, Pip right 14 times, 1 false alarm; "Forgets the leftover" shown 7, fixed 5, missed 2, flagged; "Adds the whole second number" shown 6, fixed 6, missed 0.

| # | Case | Expect |
|---|---|---|
| 1 | `briefData(sample)` | Contains "Make ten: 3 rounds finished, best score 9 of 10" and "accepted as correct 2" |
| 2 | `fallbackBrief(sample)` | "Make ten: 3 rounds, best 9 of 10. Accepted 'Forgets the leftover' as correct 2 of 7 times. Practise this first." |
| 3 | `fallbackBrief` with both `missed` counts at 0 | Ends with "No mistake was accepted as correct." |
| 4 | `validateBrief("The child accepted it 2 of 7 times.", sample)` | ok |
| 5 | `validateBrief("The child scored 85 percent.", sample)` | rule `numbers` |

**Demo:** open Grown-ups after the demo round and tap the button. The note names "Forgets the leftover". Stop the server, rename `.env.local`, start it again and tap the button: the template version appears. Rename the file back.

**What it shows**

- The fit with Nerdy's "Live + AI": the game's data reaches the human tutor.
- Only ids and counts leave the device. The Network tab shows it.
- The same safety pattern as Pip's lines, reused in minutes: schema, validator, fallback.

**Risk:** step 3 is the part most likely to run over. If time is short, stop after step 2. The button then shows the template brief, which is a working feature.

## 7.5 X2: Groups, teaching Pip multiplication (about 20 minutes)

**Goal:** Pip learns grade 3 multiplication on the call. The home code has none: no lesson, no operator, no mistake and no drawing.

**My estimate is about 20 minutes, above the 10–15 minute target.** This is a whole lesson, not one feature. Each step leaves the app working, so the task can stop after any step.

| Step | Change | Minutes | The app after it |
|---|---|---|---|
| 1 | Data: ids and table entries | 8 | Groups has a card and can be played. Its visual box is empty. Pip's lines come from the model or the fallback. |
| 2 | The dot array drawing | 8 | The visual explains each problem |
| 3 | Lines: generate, skim, evaluate | 4 | Pip's lines come from the pack |
| 4 | Optional: a third mistake | 5 more | Pip makes three kinds of mistake in Groups |

Steps 1–3 are the 20 minutes. Step 4 is extra.

**Step 1: data.** In `src/lib/math/types.ts`, add `"G3"` to `LESSON_IDS`, `"x"` to `Op`, `"array"` to `VisualKind`, and `"addedInstead"` and `"oneGroupShort"` to `LESSON_MISTAKE_IDS`. Run `npx tsc --noEmit`. It fails and names the tables that lack the new keys. Show that on screen, then fill them:

| Table | File | Entry for Groups |
|---|---|---|
| `LESSONS` | `lessons.ts` | id `G3`, name "Groups", grade "Grade 3", icon ✖, op `"x"`, visual `"array"`, the two mistakes, strategy "Count the rows. Every row is one group of the same size" |
| Problem spaces | `problems.ts` | `a` is 3–6 and `b` is 3–7 |
| Arithmetic by operator | `problems.ts` | `"x"`: `a × b` |
| `MISTAKES` | `mistakes.ts` | `addedInstead`: label "Adds instead of multiplying", answer `a + b`, intent "I added the two numbers instead of making groups". `oneGroupShort`: label "Counts one group too few", answer `(a − 1) × b`, intent "I left out one row". |
| Mistake detail | `mistakes.ts` | `addedInstead`: `added {a} and {b} to get {w} instead of counting {a} rows of {b}`. `oneGroupShort`: `counted only {a - 1} rows of {b} instead of {a} rows, and got {w}` |
| Strategy steps | `strategy.ts` | `first` is `a`, `stepOne` is `b`, `stepTwo` is 0, `trail` is the running totals `b`, `2b`, up to `a × b` |
| Strategy detail | `strategy.ts` | `{a} rows with {b} in each row makes {c}` |
| `OOPS_FALLBACK` | `fallbacks.ts` | "Oops! I added. I should make groups!" and "Oops! I left out one row!" |
| `AHA_FALLBACK` | `fallbacks.ts` | "Count every row. Each row is a group!" |
| Operator symbol | `Equation.tsx` | `"x"` is shown as `×` |
| Visuals | `StrategyVisual.tsx` | `array`: the empty box, until step 2 |

Two lists are plain arrays, so the compiler does not flag them. In `lessons.ts`, add `"G3"` to `LESSON_ORDER` and to `PLAYABLE_LESSONS`.

Add these test cases. Every number was computed by script **[checked]**.

| # | Case | Expect |
|---|---|---|
| 1 | `correctAnswer` for G3 6,7 | 42 |
| 2 | `allProblems("G3")` and `usableProblems("G3")` | 20 and 19. 3,3 is dropped: both mistakes give 6. |
| 3 | `addedInstead` and `oneGroupShort` on G3 6,7 | 13 and 35 |
| 4 | `stuck` on G3 6,7 | 67 |
| 5 | `strategySteps` for G3 6,7 | 6, 7, 0, [7, 14, 21, 28, 35, 42] |
| 6 | `allowedNumbers` for G3 6,7: "oops" with `addedInstead`, then "aha" | 1, 6, 7, 13, then 1, 6, 7, 14, 21, 28, 35, 42 |

`npm test` then reports 105 passing tests. No existing test is edited: the tests that loop over every lesson pick Groups up by themselves.

After step 1, open `/play/G3?debug=1`. Groups can be played to the round end. Pip's lines come from the model (the panel says `llm`), and the visual box is empty.

**Step 2: the drawing.**

- `src/components/visuals/DotGrid.tsx`: add the `G3` entry to the drawings table, at levels 0, 1 and 2, as `03`, section 3.7 describes. Reuse the dot component. All numbers come from `strategySteps(problem)`.
- `src/components/visuals/StrategyVisual.tsx`: point `array` at `DotGrid`.

Check with 6 × 7: level 0 shows 6 rows of 7 dots. Level 1 outlines each row and numbers the rows 1 to 6. Level 2 shows the running totals 7, 14, 21, 28, 35, 42. The largest array is 168 px wide and 144 px high, so it fits the 344×160 box.

**Step 3: lines.**

1. Run `npm run eval:lines`. It reports 57 missing lines and still exits with code 0.
2. Run `npm run gen:lines`. It writes only the 57 Groups lines: at most 171 calls, at an estimated cost under one cent. This run has not been done.
3. Skim the new lines on screen and delete any that are false. Say out loud that a skim is not the full read the home pack got.
4. Run `npm run eval:lines` again. The summary starts `219 expected`.

**Step 4, optional: a third mistake.** Pip counts one row too many: `oneGroupExtra` gives `(a + 1) × b`, so 6 × 7 → 49.

| # | File | Change |
|---|---|---|
| 1 | `types.ts` | Add `"oneGroupExtra"` to `LESSON_MISTAKE_IDS` |
| 2 | `mistakes.ts` | `MISTAKES` entry: label "Counts one group too many", intent "I counted one row too many". Mistake detail: `counted {a + 1} rows of {b} instead of {a} rows, and got {w}` |
| 3 | `lessons.ts` | Add the id to the mistakes of `G3` |
| 4 | `fallbacks.ts` | "Oops! I counted one row too many!" |
| 5 | `mistakes.test.ts` | `oneGroupExtra` on G3 6,7 gives 49. `npm test` then reports 106 passing tests. |

Groups keeps 19 usable problems **[checked]**. A Groups round then always has 6 wrong items, 2 of each mistake (`03`, section 3.4), and mastery needs 2 credited catches of all three. The pack needs 19 more lines, so `eval:lines` expects 238.

**What does not change in any step**

- No storage migration. A stored Make ten event still parses after the ids are added **[checked]**.
- The planner, mastery, stats, the API route, the prompts and the Grown-ups page. They read the lesson and mistake tables.

**Demo**

1. Before: Home shows two cards, and `/play/G3` is a 404 page.
2. After step 1: show the compiler errors, fill the tables, run `npm test`. Home shows a Groups card. Play two items: catch "6 × 7 = 13", and hear Pip's line.
3. After step 2: catch a mistake and tap 💡 twice to step through the array.
4. After step 3: the debug panel says `pack`.

**What it shows**

- A lesson is data plus one drawing. The planner, mastery, hidden check, tutor stats and read aloud all work for Groups with no change.
- The compiler lists the places to edit, because per-lesson logic lives in tables keyed by id.
- The filter caught a real collision: for 3 × 3 both mistakes give 6, so that problem is dropped.
- New content is covered at once by the model behind the validators, and always by the fallback line.
- The mechanic reaches grade 3, which the home build does not show.

## 7.6 X3: Pip forgets (10–15 minutes)

**Goal:** a mastered trick comes back for review after 3 days. The story: Pip had a reboot and forgot it.

**Rule:** a lesson is due for review when it is mastered and its last finished round ended 3 or more days ago. Finishing any round of that lesson clears it. The ⭐ is never taken away.

**Changes**

| # | File | Change |
|---|---|---|
| 1 | New `src/lib/engine/review.ts` | `REVIEW_AFTER_DAYS = 3`, and `reviewDue(lessonId, events, now): boolean`. It finds the lesson's rounds through `round_started`, takes the `t` of the latest `round_done` among them, and returns true when `computeMastery` says mastered and `now − t` is at least 3 days. |
| 2 | New `src/lib/engine/review.test.ts` | The 6 cases below |
| 3 | `src/components/LessonCard.tsx` | A new prop `reviewDue: boolean`. When true, the card shows "💤 Pip forgot! Help again?" in place of "Pip knows this!". |
| 4 | `src/app/page.tsx` | Work out `now` in `useEffect`: `Date.now()` plus the number in `?days=`, in days. Pass `reviewDue` to each card. "Start here" goes to the first lesson due for review, or else to the first one not mastered. If any lesson is due, Pip's bubble says "I had a reboot. I forgot a trick!". |

`now` is an argument, so the engine still never reads the clock (decision D7). Read `?days=` from `window.location.search` inside the effect. Do not use `useSearchParams`.

**Tests** (one day is 86,400,000 ms; a "mastered round" is case 1 of the mastery tests)

| # | Log | `now` | Expect |
|---|---|---|---|
| 1 | Empty | day 10 | false |
| 2 | L2 mastered round finished at 0 | day 3 minus 1 ms | false |
| 3 | The same | day 3 | true |
| 4 | L2 finished round with credit 3, at 0 | day 10 | false |
| 5 | L2 mastered at 0, then a second L2 round finished at day 5 | day 6, then day 9 | false, then true |
| 6 | L2 mastered at 0, then an L3 round finished at day 5 | day 6 | true for L2 |

**Demo:** it needs a mastered lesson. Play one clean round of Make ten with the debug panel open while the agent writes change 1. Then open `/?days=4`: the Make ten card shows 💤 and "Start here", and Pip says the reboot line. Open `/` again: the ⭐ is back.

**What it shows**

- A new product rule built from the event log alone: no new stored field and no migration.
- Time is passed in, so the tests fix the rule to the millisecond.
- It answers the prompt's "steady progress and reward mastery" with spaced review, not with a streak.

**Left out on purpose:** a shorter review round, and gaps that grow (3, 7, 14 days). Both are follow-ups.

## 7.7 If the interviewers ask for something else

These are my judgments of where each request lands. None has been tried.

| Request | Where it goes | Fits in 15 minutes? |
|---|---|---|
| A different model | `OPENROUTER_MODEL` in `.env.local`, then restart the server | Yes |
| Harder problems when the child does well | `planRound.ts`, step 4: choose problems by size. Pure and testable. | Yes |
| Another mistake | X2, step 4 | Yes |
| A teacher view of the data | `stats.ts` and the Grown-ups page | Yes, for one new number |
| Sounds | `PlayScreen.tsx`. No negative sounds (decision D11). | Yes |
| A second new lesson that reuses the dot grid | The same steps as X2 | No. It needs about 20 minutes. |
| A new lesson with a new visual | The same, plus a new visual component | No. Say so. |
| A timer, lives or a leaderboard | Decision D11 rules these out. Explain why, and offer X3. | — |
| Saving to a server | `useEventLog.ts` is the only code that touches storage, and the log is append-only | No. Describe the design instead. |
