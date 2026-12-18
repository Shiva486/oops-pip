# 6. Build plan for coding agents

## 6.1 Rules for every task

1. Read `00`, section 0.5 first. Those decisions are fixed.
2. Read `AGENTS.md` in the project root before writing any Next.js code. It points to the guides for this Next.js version.
3. Touch only the files the task lists. If the task seems to need another file, stop and report.
4. Do not write code for a later task.
5. Write the tests the task names. They are the cases in `05d`, section 5d.6, with the exact numbers given there. Write one `it` per table row, so the test counts in each task can be checked.
6. **Finish gate.** All three must exit with code 0: `npm test`, `npx tsc --noEmit`, `npm run build`. Then do the task's manual checks in Chrome's device view at 360×640.
7. Commit with the task id, for example `H3: engine core and debug panel`.
8. End with a short report: what was built, what was not, and anything that differs from these documents.
9. Keep per-lesson logic in tables keyed by id, as `05b`, section 5b.1 says. Write no `if` or `switch` on a lesson id or an operator. Live task X2 depends on this.

## 6.2 Overview

| Task | Name | Minutes | Running total | Where |
|---|---|---|---|---|
| H1 | Scaffold, tooling, static Home | 20 | 0:20 | Home |
| H2 | Math core for three lessons | 25 | 0:45 | Home |
| H3 | Engine core and the debug panel | 35 | 1:20 | Home |
| H4 | Play loop, text only | 50 | 2:10 | Home |
| H5 | Ten-frame visual and the help ladder | 35 | 2:45 | Home |
| | **Minimum viable version: Make ten is playable for a full round** | | **2:45** | |
| H6 | Mastery, round end, storage, Home progress | 35 | 3:20 | Home |
| H7 | Line validation and prompts | 30 | 3:50 | Home |
| H8 | `/api/line`, the resolver and the hook | 35 | 4:25 | Home |
| H9 | Read aloud | 15 | 4:40 | Home |
| H10 | Take away visual | 15 | 4:55 | Home |
| H11 | Line pack: generate, evaluate, review | 20 | 5:15 | Home |
| H12 | Grown-ups view | 20 | 5:35 | Home |
| H13 | Final checks | 15 | 5:50 | Home |
| S1 | Number line, which opens Count on | 30 | stretch | Home |
| X2 | Groups: teach Pip multiplication | about 20 | | Live |
| X1 | Tutor brief | 10–15 | | Live |
| X3 | Pip forgets | 10–15 | | Live |

- **The minutes are my estimates. Nothing here has been built, so they are untested.**
- The required tasks total 5 h 50 min. **Moving Groups to the call and adding read aloud changed the total by only about 5 minutes.** By my estimate Groups cost about 20 minutes at home and read aloud costs 15. The plan still has almost no slack.
- **If time runs short, cut in this order:** S1, then H11 (Pip uses the model and the fallback lines), then H10 (Take away stays hidden, leaving one lesson).
- Do not cut H9: read aloud is how Pip's lines reach a child who cannot read them. Do not cut H12: live task X1 builds on it.
- The home code has no multiplication. Groups is live task X2.
- Until S1 is done, Count on has no card, and "Start here" sits on Make ten.
- X1–X3 are specified in `07`.

## 6.3 Home tasks

### H1. Scaffold, tooling, static Home (20 min)

**Files:** everything the scaffold creates; `package.json`; `vitest.config.ts`; `.env.local`; `src/app/layout.tsx`; `src/app/globals.css`; `src/app/page.tsx`; `src/lib/math/types.ts`; `src/lib/math/rng.ts`; `src/lib/math/rng.test.ts`.

**Steps**

1. Run the setup commands in `05a`, section 5a.1, then `git init` in `e:\Code\oops-pip`.
2. **The candidate does this step, not the agent.** `e:\Code\.clineignore` keeps agents away from `.env.local`. Copy `e:\Code\.env.local` to `e:\Code\oops-pip\.env.local`. In the copy, set `OPENROUTER_MODEL=google/gemini-2.5-flash-lite`. Never print the key.
3. Add the scripts `test`, `gen:lines` and `eval:lines` from `05a`, section 5a.1.
4. Create `vitest.config.ts` with exactly this content (it was run and works):

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
```

5. `layout.tsx`: remove every `next/font` import and font variable. Apply `05d`, section 5d.1.
6. `globals.css`: keep `@import "tailwindcss";`. Remove the rest. Add the colors and the font stack from `02`, section 2.5.
7. `page.tsx`: a 🤖 emoji at 72 px and the line "Hi! I'm Pip. Can you check my math?" at 22 px. The real Pip comes in H4.
8. Delete the `.svg` files in `public/`.
9. Create `types.ts` from `05a`, section 5a.3, and `rng.ts` from `05b`, section 5b.1.

**Tests:** `math/rng.test.ts`, 5 cases.

**Acceptance**

- `npm run dev`, then `http://localhost:3000` shows the line on a `#FFFBEB` page in a centred column at most 480 px wide.
- `npm test` reports 5 passing tests.
- `git check-ignore .env.local` prints `.env.local`.
- `src/app/layout.tsx` contains no `next/font`.

### H2. Math core for three lessons (25 min)

**Files:** in `src/lib/math/`: `lessons.ts`, `mistakes.ts`, `problems.ts`, `strategy.ts`, `problems.test.ts`, `mistakes.test.ts`, `strategy.test.ts`.

**Steps**

1. `lessons.ts`: `LESSON_ORDER`, `LESSONS`, `isLessonId`, and `PLAYABLE_LESSONS = ["L2"]`. Build `L1`, `L2` and `L3` only, and nothing for Groups: no lesson, no operator and no mistake. Names, grades and mistakes come from `03`, section 3.1. Icons come from the Home wireframe in `02`. `strategy` is the "aha" text in `03`, section 3.3.
2. `mistakes.ts`: `MISTAKES` and `applyMistake` from `03`, section 3.3. Leave `mistakeDetail` for H7.
3. `problems.ts`: the spaces and the filter from `03`, section 3.2.
4. `strategy.ts`: `strategySteps` from `05b`, section 5b.1. Leave `strategyDetail` for H7.

**Tests:** problems 9, mistakes 6, strategy 4.

**Acceptance:** `npm test` reports 24 passing tests. The Home page is unchanged.

### H3. Engine core and the debug panel (35 min)

**Files:** in `src/lib/engine/`: `events.ts`, `derive.ts`, `weights.ts`, `planRound.ts`, `derive.test.ts`, `weights.test.ts`, `planRound.test.ts`. Also `src/lib/flags.ts`, `src/lib/flags.test.ts`, `src/app/play/[lessonId]/page.tsx`, `src/components/PlayScreen.tsx`, `src/components/DebugPanel.tsx`.

**Steps**

1. `events.ts` from `05b`, section 5b.3.
2. `derive.ts`, `weights.ts` and `planRound.ts` from `05b`, section 5b.2, following the rules in `03`, sections 3.4 to 3.6.
3. `flags.ts` and the Play page from `05d`, section 5d.1.
4. `PlayScreen.tsx`, for now: a client component that plans one round with `planRound(lessonId, [], createRng(seed))` and renders only `DebugPanel`. Work out the seed and the plan inside `useEffect`, not during render, so the server and the browser render the same page.
5. `DebugPanel.tsx` from `05d`, section 5d.3. Pass `lineSource: null`.

**Tests:** derive 9, weights 5, planRound 9, flags 3.

**Acceptance**

- `npm test` reports 50 passing tests.
- `/play/L2?seed=42&debug=1` shows seed 42 and 10 planned items. Item 1 is a stuck-together answer, such as `8+6 → 86 stuck`. A reload shows the same 10 items.
- `/play/L2?seed=43&debug=1` shows a different list.
- `/play/L2` shows no panel. `/play/L9` and `/play/L1` show the 404 page.

### H4. Play loop, text only (50 min)

**Files:** `src/hooks/useEventLog.ts`; in `src/lib/lines/`: `keys.ts`, `keys.test.ts`, `fallbacks.ts`; in `src/components/`: `Pip.tsx`, `SpeechBubble.tsx`, `Equation.tsx`, `VerdictButtons.tsx`, `NumberPad.tsx`, `ProgressDots.tsx`, `LessonCard.tsx`, `PlayScreen.tsx`; `src/app/page.tsx`; `src/app/globals.css`.

**Steps**

1. `useEventLog.ts` with the interface in `05b`, section 5b.5, but **in memory only**. `ready` turns true in a `useEffect`. Nothing is saved. Storage comes in H6.
2. `keys.ts` and `fallbacks.ts` from `05c`, section 5c.1.
3. The components from `05d`, section 5d.3, with the sizes in `02`, section 2.5. Draw Pip as "Pip drawing" in `05d` says.
4. `PlayScreen.tsx`: the state machine and the bubble table in `05d`, section 5d.4. For now the "oops" line is `STUCK_LINE` or `fallbackLine(ctx)`, and the "aha" line is `fallbackLine(ctx)`.
5. Leave an empty box 344 px wide and 160 px high where the visual will go. Do not show 💡 yet.
6. In phase `roundEnd`, show "Pip is getting it!" with the buttons "Play again ➜" and "🏠 Pick a trick". `RoundEnd` comes in H6.
7. Home: Pip, the bubble, one `LessonCard` for each lesson in `PLAYABLE_LESSONS`, and the locked card. For now `LessonCard` takes only `lesson` and `startHere`. The first card gets `startHere`.
8. `globals.css`: add `shake` (the answer box moves 6 px left and right once, in 300 ms) and `bob` (Pip moves 3 px up and down in a 2 s loop). Switch both off under `prefers-reduced-motion`.

**Tests:** keys 5.

**Acceptance** (use `/play/L2?seed=42&debug=1`; the panel shows which items Pip gets wrong)

- `npm test` reports 55 passing tests.
- One tap on the Home card opens Play. After about 600 ms, item 1 shows a stuck-together answer.
- The four paths in `02`, section 2.2 behave as its table says: catch, miss, accept and false alarm.
- Two wrong tries fill in the correct answer and open the feedback phase.
- Every item ends by showing the correct answer and a Next button.
- Digit keys, Backspace and Enter work on the pad. A third digit is ignored.
- After item 10 the round-end text shows. "Play again" starts a round with a different plan.
- At 360×640 the Play screen does not scroll. Measured in DevTools, Yes! and Oops! are at least 96 px high and every pad key is at least 76×64 px.

### H5. Ten-frame visual and the help ladder (35 min)

**Files:** `src/components/visuals/StrategyVisual.tsx`, `src/components/visuals/DotGrid.tsx`, `src/components/PlayScreen.tsx`.

**Steps**

1. `DotGrid.tsx`: a drawings table of type `Partial<Record<LessonId, ...>>` with one entry, for `L2`, at levels 0, 1 and 2, as `03`, section 3.7 describes. All numbers come from `strategySteps(problem)`. A lesson with no entry gets the empty 344×160 box. Draw the dot, the ring and the frame as small components, so later drawings reuse them.
2. Give the SVG `role="img"` and an `aria-label` such as "8 dots and 6 rings".
3. `StrategyVisual.tsx`: a table keyed by `VisualKind`, with `DotGrid` for `tenFrames` and the empty box for `numberLine`.
4. `PlayScreen.tsx`: put `StrategyVisual` in the box. Show 💡 in the fix phase while `level` is below 2. A tap appends `help_used` and raises the level.

**Tests:** none new.

**Acceptance** (use `/play/L2?seed=42&debug=1`)

- `npm test` still reports 55 passing tests.
- For 8 + 6: level 0 shows 8 filled dots in the first frame and 6 rings in the second. Level 1 shows 2 highlighted rings filling the first frame and 4 rings left in the second. Level 2 adds the labels "10" and "4".
- A catch opens at level 0. A miss opens at level 1. A wrong try raises the level by one. Feedback always shows level 2.
- 💡 raises the level and disappears at level 2. Tapping it does not use up a try.
- The visual fits its box at 360×640, and the screen still does not scroll.

**This is the minimum viable version.** A child can play a full round of Make ten with visuals and help, with no LLM and no storage.

### H6. Mastery, round end, storage, Home progress (35 min)

**Files:** `src/lib/engine/mastery.ts`, `src/lib/engine/mastery.test.ts`; `src/lib/storage/storage.ts`, `src/lib/storage/migrate.ts`, `src/lib/storage/migrate.test.ts`; `src/hooks/useEventLog.ts`; `src/components/RoundEnd.tsx`, `src/components/LessonCard.tsx`, `src/components/PlayScreen.tsx`; `src/app/page.tsx`.

**Steps**

1. `mastery.ts` from `05b`, section 5b.2, with the rules in `03`, section 3.5.
2. `storage.ts` and `migrate.ts` from `05b`, section 5b.5. Leave `readCachedLine` and `writeCachedLine` for H8.
3. `useEventLog.ts`: load with `loadState` inside `useEffect`, and save on every change.
4. `RoundEnd.tsx` from the wireframe in `02`, section 2.1. When the round is mastered, run `canvas-confetti` for 1.5 s, unless `prefers-reduced-motion` is set.
5. `LessonCard.tsx`: add the `mastery` prop. Show the bar and "N of 10" when `bestCredit` is not null, and ⭐ with "Pip knows this!" when mastered.
6. Home: compute `computeMastery` for each playable lesson. "Start here" goes on the first one that is not mastered.

**Tests:** mastery 6, migrate 6.

**Acceptance**

- `npm test` reports 67 passing tests.
- Play a round with the debug panel open and answer everything correctly. The round end says "Pip learned the trick!" with confetti and a ✓ beside each mistake.
- Play a round and miss three items. The round end says "Pip is getting it!" with no confetti.
- Home shows the bar, "N of 10" and ⭐. They are still there after a reload.
- DevTools → Application → Local Storage shows the key `oopspip:state` with `"version":1`.
- Replace that value with `xyz` and reload. The app starts empty and the console shows no error.
- Leave a round halfway. Home shows no change for that round.

### H7. Line validation and prompts (30 min)

**Files:** `src/lib/lines/validate.ts`, `src/lib/lines/validate.test.ts`, `src/lib/lines/prompts.ts`, `src/lib/lines/prompts.test.ts`; `src/lib/math/mistakes.ts`; `src/lib/math/strategy.ts`.

**Steps**

1. Add `mistakeDetail` to `mistakes.ts` and `strategyDetail` to `strategy.ts`, using the templates in `05c`, section 5c.6. Copy the wording exactly.
2. `validate.ts` from `05c`, section 5c.1: the five rules in order, the banned words, `numbersIn`, `allowedNumbers` and `parseLineReply`.
3. `prompts.ts` from `05c`, sections 5c.2 and 5c.6. Copy the system prompt and both user prompts exactly. Do not reword them: the pass rates in `05c` were measured with this wording.

**Tests:** validate 21, prompts 4.

**Acceptance:** `npm test` reports 92 passing tests. The app looks and plays as it did after H6. This task makes no network call.

### H8. `/api/line`, the resolver and the hook (35 min)

**Files:** `src/data/lines.json`; `src/lib/lines/schemas.ts`, `src/lib/lines/resolve.ts`; `src/lib/server/openrouter.ts`, `src/lib/server/generateLine.ts`; `src/app/api/line/route.ts`; `src/hooks/useLine.ts`; `src/lib/storage/storage.ts`; `src/components/PlayScreen.tsx`; `src/secrets.test.ts`.

**Steps**

1. `lines.json`: the empty pack in `05c`, section 5c.5.
2. `schemas.ts` and the route from `05c`, section 5c.4. The two server files from section 5c.3.
3. `storage.ts`: add `readCachedLine` and `writeCachedLine`.
4. `resolve.ts` from `05c`, section 5c.5. `useLine.ts` from `05d`, section 5d.5.
5. `PlayScreen.tsx`: get both lines from `useLine`. Pass the source of the line on screen to `DebugPanel`.
6. `secrets.test.ts` from `05d`, section 5d.6.

**Tests:** secrets 2.

**Acceptance**

- `npm test` reports 94 passing tests.
- With `npm run dev` running, this returns a `text`, and a `source` of `llm` or `fallback`. A fallback also has a `reason`:

```powershell
$body = '{"kind":"oops","lessonId":"L2","mistakeId":"forgotLeftover","a":8,"b":6}'
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/line -ContentType 'application/json' -Body $body
```

- The same call with `"a":2,"b":2` fails with status 400.
- Stop the server, rename `.env.local` to `.env.local.off`, start the server and repeat the first call: `source` is `fallback` and `reason` is `no_key`. The game still plays. Rename the file back.
- `/play/L2?seed=42&debug=1`: after a catch, the bubble shows three dots for about a second, then a line, and the panel says `llm`. The number pad works while the dots show.
- DevTools → Local Storage shows the key `oopspip:lines` with that line in it.
- With `&llm=off` added, the Network tab shows no request to `/api/line`, and the panel says `fallback`.
- In the Network tab, the request body holds only `kind`, `lessonId`, `mistakeId`, `a` and `b`.

### H9. Read aloud (15 min)

**Files:** `src/hooks/useSpeech.ts`, `src/components/PlayScreen.tsx`.

**Steps**

1. `useSpeech.ts` from `05d`, section 5d.5.
2. `PlayScreen.tsx`: speak each new line in the bubble, including "I think it's 14!". Do not speak while the bubble shows three dots. Add the 🔊 button to the top bar, shown only when `supported` is true.
3. Pass `settings.readAloud` from `useEventLog` to `useSpeech`. It defaults to true. The switch that changes it comes with the Grown-ups page in H12.

**Tests:** none new.

**Acceptance**

- `npm test` still reports 94 passing tests.
- After the first tap on the Play page, each new line is spoken once. 🔊 repeats the current line.
- A line that arrives late from the model is spoken when it appears.
- Moving to the next item stops any speech still playing.
- In DevTools → Local Storage, set `readAloud` to `false` inside `oopspip:state` and reload. Nothing is spoken, and the game plays as before.

### H10. Take away visual (15 min)

**Files:** `src/components/visuals/DotGrid.tsx`, `src/lib/math/lessons.ts`.

**Steps**

1. `DotGrid.tsx`: add the `L3` entry to the drawings table, at levels 0, 1 and 2, as `03`, section 3.7 describes. All numbers come from `strategySteps(problem)`.
2. `lessons.ts`: set `PLAYABLE_LESSONS` to `["L2", "L3"]`.

**Tests:** none new.

**Acceptance**

- `npm test` still reports 94 passing tests.
- Home shows two lesson cards and the locked card. `/play/L3` no longer shows the 404 page.
- For 13 − 4: level 0 shows 10 dots and 3 dots. Level 1 crosses out the 3. Level 2 crosses out 1 more and shows "take 3" and "take 1". A crossed-out dot is a ring with a line through it.
- The visual fits its box, and the screen does not scroll at 360×640.
- A full round of Take away can be played to the round end.

### H11. Line pack: generate, evaluate, review (20 min)

**Files:** `scripts/generate-lines.ts`, `scripts/eval-lines.ts`, `src/data/lines.json`.

**Steps**

1. Write both scripts from `05c`, section 5c.8.
2. Run `npm run gen:lines`, then `npm run eval:lines`.
3. **The candidate does this step, not the agent.** Read every line in `src/data/lines.json`. Delete each line that is false, confusing, or gives the answer away. Section 5c.6 of `05c` shows three such lines that passed every validator.
4. Run `npm run gen:lines` again to refill the gaps, and read the new lines. Do this at most twice. Any gap left uses the fallback line.
5. Run `npm run eval:lines` once more, then commit the pack.

**Tests:** none new.

**Acceptance**

- `npm run eval:lines` prints a summary line that starts `162 expected` and exits with code 0.
- `/play/L2?debug=1`: after a catch, the panel says `pack`, and the line appears with no dots.
- `/play/L2?debug=1&pack=off` still reaches the model, as in H8.

The full run has not been done. It covers the two playable lessons: 54 problems and 162 lines. It makes at most 486 calls, at an estimated cost of $0.02. On a sample of 48 entries, 46 passed on the first try and all 48 within 3 tries (`05c`, section 5c.6).

### H12. Grown-ups view (20 min)

**Files:** `src/lib/engine/stats.ts`, `src/lib/engine/stats.test.ts`, `src/app/grownups/page.tsx`, `src/app/page.tsx`.

**Steps**

1. `stats.ts` from `05b`, section 5b.2.
2. The Grown-ups page from the wireframe in `02`, section 2.1: the read-aloud switch wired to `setReadAloud`, one block per entry of `computeStats(events)`, and "Reset progress" with its confirm step.
3. Home: add the "For grown-ups" link under the cards.

**Tests:** stats 5.

**Acceptance**

- `npm test` reports 99 passing tests.
- Play one round of Make ten and miss the same mistake twice. Grown-ups shows a Make ten block whose counts match what was played, with "May share this mistake" on that mistake.
- With no events, the page says "No practice yet" and shows no block.
- With the read-aloud switch off, nothing is spoken on Play, and the setting survives a reload.
- "Reset progress" asks first. **Keep** changes nothing. **Erase** empties the page and clears the progress on Home.
- At 360 px wide, nothing scrolls sideways and no text is smaller than 16 px.

### H13. Final checks (15 min)

**Files:** `README.md`. Other files only to fix a failed check.

**Steps**

1. Replace `README.md` with: what the app is in two sentences, how to run it (`npm install`, `.env.local`, `npm run dev`), the four URL flags, the two scripts, and a link to these documents.
2. Copy `e:\Code\docs` to `e:\Code\oops-pip\docs` and commit it.
3. Run the finish gate, then every check below.

**Checks**

- A fresh visit: one tap from Home to the first problem, and the first item is a stuck-together answer.
- A full round of each playable lesson at 360×640, with no scrolling on Play and nothing clipped.
- Pip's lines are spoken in the browser that will be used on the call.
- Play a round using only the keyboard: Tab, Enter and the digit keys.
- With `.env.local` renamed and the server restarted, every screen works. Rename it back.
- In DevTools, set the network to Offline after the page has loaded. A round can still be finished.
- With `prefers-reduced-motion` emulated in DevTools, there is no confetti and Pip does not bob.
- `git status` does not list `.env.local`. `git log -p` does not contain the key.
- A search of `src/` for `G3` and for `Groups` finds nothing. The home code has no multiplication.

## 6.4 Stretch task

Do this only if H1–H13 are finished and checked.

### S1. Number line, which opens Count on (30 min)

**Files:** `src/components/visuals/NumberLine.tsx`, `src/components/visuals/StrategyVisual.tsx`, `src/lib/math/lessons.ts`, `src/data/lines.json`.

**Steps**

1. `NumberLine.tsx`: levels 0, 1 and 2 for `L1`, as `03`, section 3.7 describes.
2. `StrategyVisual.tsx`: point `numberLine` in the visuals table at it.
3. `lessons.ts`: set `PLAYABLE_LESSONS` to `["L1", "L2", "L3"]`.
4. Run `npm run gen:lines`. It writes only the 72 Count on lines. The candidate reads them, as in H11.

**Acceptance**

- Home shows three lesson cards. On a fresh visit, "Start here" is on Count on.
- For 6 + 3 and for 3 + 6: the marker sits on 6, level 1 draws 3 hops, and level 2 numbers the hops and highlights 9.
- A full round of Count on can be played to the round end. `/play/L1` no longer shows the 404 page.
- `npm run eval:lines` prints a summary line that starts `234 expected` and exits with code 0.

## 6.5 After the home build

This is the state the plan aims for. Nothing has been built yet.

| Item | Expected state |
|---|---|
| Unit tests | 99, all passing |
| Playable lessons | Make ten and Take away. Count on too, if S1 was done. |
| Read aloud | On by default, with a switch on the Grown-ups page |
| Works with no key and with `?llm=off` | Yes |
| Line pack | 162 lines, or fewer with fallbacks filling the gaps |
| Multiplication | None in the code. Live task X2 adds it. |
| Ready for the live tasks | X1 needs H12. X2 needs H10 and H11. X3 needs H6. |
