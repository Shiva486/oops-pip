## H3
- Play page reads params/searchParams inside a <Suspense> child because next.config has cacheComponents: true. Follow this pattern for any page that reads params.
- DebugPanel declares a temporary LineSource union. H8: replace it with the import from lib/lines/resolve.ts.
## H4
- `Equation` has an extra optional `shake` prop (a counter raised on each wrong try). The answer box remounts and plays the `shake` animation when it changes. 05d lists no such prop; PlayScreen is the only caller.
- `globals.css` has a third animation, `hop` (Pip moves up 6 px once, for the `happy` mood), besides `shake` and `bob`. 05d's mood table needs it. All three are off under `prefers-reduced-motion`. The thinking antenna and the bubble dots use Tailwind's `animate-pulse`, behind `motion-safe:`.
- `fallbackLine` returns the lesson's "aha" line for an "oops" context with a null mistake. 05c does not say what that case returns, and `PlayScreen` never calls it that way.
- `useEventLog` also exports the `Settings` and `EventLog` types. `readAloud` is held in memory only (default true).
- `PlayScreen` has the 344x160 box as an empty `VisualBox` (no border) and does not use `level` yet. `level` is tracked in state for H5. The bubble says "Look at the dots!" before the dots exist.
- Round end shows only "Pip is getting it!", "Play again âžœ" and "Pick a trick", as the H4 plan says. H6 adds `RoundEnd`, mastery, confetti and the "Pip learned the trick!" case.
- `app/page.tsx` is still a server component (no hooks yet). 05d lists Home as a client component, which H6 needs once it reads the event log. Add `"use client"` then.
- `fallbackLine` / `STUCK_LINE` are used directly, so there is no ðŸ’¡ button, no `help_used` event and no `useLine`. Those come in H5 and H8.
- Not done here: the manual checks at 360x640 in Chrome (heights, no scroll, tap sizes). No browser was available to the agent. By arithmetic, the fix phase is about 624-629 px high, so verify it in DevTools.
- `git status` still shows `.clinerules` as modified. That change was there before H4 and is not part of it. H4 is not committed.
## H5
- `DotGrid.tsx` also exports `EmptyVisualBox` (the empty 344x160 box). `StrategyVisual` uses it for `numberLine` and `DotGrid` uses it for a lesson with no drawing. H10 and S1 reuse it, and S1 replaces the `numberLine` placeholder inside `StrategyVisual.tsx`.
- The ten-frames are drawn at the left of the box (frame 1 at x=8, frame 2 at x=172) rather than centred. This leaves the bottom-right 64x64 corner free for the ðŸ’¡ button. 03 section 3.7 does not say where the frames sit.
- ðŸ’¡ is a 64x64 yellow button (with a 4 px ink border) in the bottom-right corner of the visual box, with `aria-label="Show me"`. 02 draws it beside the box. This keeps the box at 344x160 and the Play screen height unchanged.
- The SVG `aria-label` changes with the level: "8 dots and 6 rings" at level 0, then it names the highlighted rings, and at level 2 also the labels.
- Tapping ðŸ’¡ appends `help_used` (level 1 or 2) and does not touch `wrongTries`. A wrong try raises the level without writing `help_used`, as 05b says.
- Level 1 and level 2 draw the 2 highlighted rings in frame 1's empty cells and keep frame 2 at the 4 rings left, as 03 describes. The dots and rings are drawn with r=11 and r=10 (a 4 px stroke), inside 28 px cells.
- L3 and L1 draw the empty box for now. H10 adds the L3 drawing and S1 the number line.
- Checked: `npm test` 55 passing, `npx tsc --noEmit` and `npm run build` exit 0. Server-rendered SVG for 8+6: level 0 has 8 filled dots and 6 rings, level 1 adds 2 highlighted rings (4 left in frame 2), level 2 adds the labels "10" and "4".
- Not done: the manual checks in Chrome at 360x640 (no scroll, the ðŸ’¡ flow, shake) because no browser was available. By arithmetic the box does not change the height, but verify it in DevTools. The ðŸ’¡ corner (x 280-344, y 96-160) is clear of the frames (y 16-72) and the label under frame 2 (x about 230-254).
- H5 is not committed. `git status` still shows the H4 files as untracked or modified, and `.clinerules` as modified (as the H4 entry said), so the H4 commit may be missing. Check this before committing H5.

## H6
- `emptyState`, `StoredState` and `CURRENT_VERSION` are defined in `migrate.ts`, and `storage.ts` re-exports them. 05b lists them under `storage.ts`, but `storage.ts` imports `migrate` and `migrate` needs `emptyState`, so defining them in `storage.ts` would be a cycle. Import them from either file. The tests import `emptyState` and `capEvents` from `storage.ts`.
- `summarizeRound` takes the records of one round, and `computeMastery` groups the finished rounds' records by `roundId` for that lesson only. `RoundSummary.catches` has a key (value 0) for every mistake of the lesson. `summarizeRound` returns `roundId: ""` for an empty record list. `stuck` is not counted in `catches`.
- `useEventLog` loads with `loadState` in one effect and saves in a second effect once `ready` is true, so every change (including `setReadAloud` and `clear`) is saved. The first save after loading rewrites the same data. Two `useEventLog` instances (Home and Play) never run at once, because only one page is mounted. `saveState` returning false is ignored, so the hook keeps going from memory.
- `npx eslint src` reports one error: `react-hooks/set-state-in-effect` on the `setEvents` call in the load effect of `useEventLog`. H4's `setReady(true)` in an effect raised the same rule. Loading localStorage in an effect is what 05b requires, so the rule is not obeyed here. `npm run build` does not run ESLint and passes. H13 may want a decision on this (an `eslint-disable` comment, or `useSyncExternalStore`).
- Home is now a client component (as H4 noted). Cards and the locked card appear only once `ready` is true, so a fresh load shows Pip and the bubble first, and the cards a moment later.
- `LessonCard` bar: 10 small cells, filled with ink up to `bestCredit` and white with an ink outline after. It has `role="img"` and the label "Best round: N of 10". Beside it is the text "N of 10". When mastered, "â­ Pip knows this!" is added on its own line, so a mastered card is taller than 88 px.
- `RoundEnd` has three things 02 does not fix: the title "Pip learned the trick! â­" or "Pip is getting it!"; the line "You helped N times" (N is the round's credit); and one tip per mistake from a table keyed by mistake id (`countStart` "Start at the bigger number", `countExtra` "Hop only the small number", `forgotLeftover` "Don't forget the leftover", `addedWhole` "Only add what is left", `smallerFromBigger` "Take away to ten first", `stoppedAtTen` "Keep going after ten"). 02 gives only the first two tips, for Make ten. The row shows âœ“ when the mistake was caught and fixed twice, otherwise â—” with "Still practising". Not mastered also shows these rows.
- Confetti runs from `requestAnimationFrame` for 1.5 s (4 particles from each bottom side per frame). It is skipped under `prefers-reduced-motion`, and the effect cleanup cancels the frame and calls `confetti.reset()`.
- `PlayScreen` no longer has `ROUND_END_LINE`. In phase `roundEnd`, `say()` returns `text: null` and `RoundEnd` draws its own title and Pip. The round-end summary comes from `summarizeRound` over this round's `deriveItems` records.
- Checked: `npm test` 67 passing, `npx tsc --noEmit` and `npm run build` exit 0.
- Not done: the manual checks in Chrome (confetti, a round with 3 misses, the bar after a reload, the `oopspip:state` key, `xyz` in storage, a half round, and the round-end height at 360x640). No browser was available to the agent. By arithmetic the round end is about 570 px high with two "Still practising" rows, but verify it in DevTools.
- Not committed. H6 touched only the files the task lists, plus the new `migrate.ts` / `storage.ts` / `mastery.ts` and the two test files. `useEventLog.ts` was rewritten with LF line endings (git warns that it will convert them to CRLF; the other files are already CRLF in the working copy).
## H7
- `strategyDetail` works out `{c}` as `first + stepOne` (L1), `10 + stepTwo` (L2) and `10 - stepTwo` (L3), not with `correctAnswer`. `problems.ts` imports `mistakes.ts`, which now imports `strategy.ts`, so importing `problems.ts` into `strategy.ts` would make a cycle. The three forms equal `correctAnswer` for every usable problem. The prompts test checks 8+6 ("8 and 2 make 10, then 4 more makes 14").
- `mistakeDetail` is a table keyed by `LessonMistakeId` and takes `stepOne` and `stepTwo` from `strategySteps`. `mistakes.ts` therefore imports `strategy.ts`. `strategy.ts` imports only types.
- `prompts.ts` also exports a `LineRequestBody` interface (the return type of `buildLineRequest`). 05c gives `object`. H8's server code casts it as 05c says (`as unknown as ChatCompletionCreateParamsNonStreaming`).
- `buildLineUserPrompt` throws for an "oops" context with a null mistake. 05c does not say what that case does. Callers go through `isValidContext` first.
- `validate.ts` exports `BANNED_WORDS` as well. `numbersIn` returns the numbers in the order they appear in the text (digit runs and number words together).
- The test files follow the 05d.6 tables, one `it` per row (21 validate, 4 prompts). Row 17 is one `it` that loops over every lesson, usable problem and fallback line. Row 20 holds two inputs in one `it`, as the table does.
- Checked: `npm test` 92 passing, `npx tsc --noEmit` and `npm run build` exit 0. No network call is made. The app was not run in a browser; no UI file changed.
- Not committed.
