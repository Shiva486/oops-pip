## H3
- Play page reads params/searchParams inside a <Suspense> child because next.config has cacheComponents: true. Follow this pattern for any page that reads params.
- DebugPanel declares a temporary LineSource union. H8: replace it with the import from lib/lines/resolve.ts.
## H4
- `Equation` has an extra optional `shake` prop (a counter raised on each wrong try). The answer box remounts and plays the `shake` animation when it changes. 05d lists no such prop; PlayScreen is the only caller.
- `globals.css` has a third animation, `hop` (Pip moves up 6 px once, for the `happy` mood), besides `shake` and `bob`. 05d's mood table needs it. All three are off under `prefers-reduced-motion`. The thinking antenna and the bubble dots use Tailwind's `animate-pulse`, behind `motion-safe:`.
- `fallbackLine` returns the lesson's "aha" line for an "oops" context with a null mistake. 05c does not say what that case returns, and `PlayScreen` never calls it that way.
- `useEventLog` also exports the `Settings` and `EventLog` types. `readAloud` is held in memory only (default true).
- `PlayScreen` has the 344x160 box as an empty `VisualBox` (no border) and does not use `level` yet. `level` is tracked in state for H5. The bubble says "Look at the dots!" before the dots exist.
- Round end shows only "Pip is getting it!", "Play again ➜" and "Pick a trick", as the H4 plan says. H6 adds `RoundEnd`, mastery, confetti and the "Pip learned the trick!" case.
- `app/page.tsx` is still a server component (no hooks yet). 05d lists Home as a client component, which H6 needs once it reads the event log. Add `"use client"` then.
- `fallbackLine` / `STUCK_LINE` are used directly, so there is no 💡 button, no `help_used` event and no `useLine`. Those come in H5 and H8.
- Not done here: the manual checks at 360x640 in Chrome (heights, no scroll, tap sizes). No browser was available to the agent. By arithmetic, the fix phase is about 624-629 px high, so verify it in DevTools.
- `git status` still shows `.clinerules` as modified. That change was there before H4 and is not part of it. H4 is not committed.
## H5
- `DotGrid.tsx` also exports `EmptyVisualBox` (the empty 344x160 box). `StrategyVisual` uses it for `numberLine` and `DotGrid` uses it for a lesson with no drawing. H10 and S1 reuse it, and S1 replaces the `numberLine` placeholder inside `StrategyVisual.tsx`.
- The ten-frames are drawn at the left of the box (frame 1 at x=8, frame 2 at x=172) rather than centred. This leaves the bottom-right 64x64 corner free for the 💡 button. 03 section 3.7 does not say where the frames sit.
- 💡 is a 64x64 yellow button (with a 4 px ink border) in the bottom-right corner of the visual box, with `aria-label="Show me"`. 02 draws it beside the box. This keeps the box at 344x160 and the Play screen height unchanged.
- The SVG `aria-label` changes with the level: "8 dots and 6 rings" at level 0, then it names the highlighted rings, and at level 2 also the labels.
- Tapping 💡 appends `help_used` (level 1 or 2) and does not touch `wrongTries`. A wrong try raises the level without writing `help_used`, as 05b says.
- Level 1 and level 2 draw the 2 highlighted rings in frame 1's empty cells and keep frame 2 at the 4 rings left, as 03 describes. The dots and rings are drawn with r=11 and r=10 (a 4 px stroke), inside 28 px cells.
- L3 and L1 draw the empty box for now. H10 adds the L3 drawing and S1 the number line.
- Checked: `npm test` 55 passing, `npx tsc --noEmit` and `npm run build` exit 0. Server-rendered SVG for 8+6: level 0 has 8 filled dots and 6 rings, level 1 adds 2 highlighted rings (4 left in frame 2), level 2 adds the labels "10" and "4".
- Not done: the manual checks in Chrome at 360x640 (no scroll, the 💡 flow, shake) because no browser was available. By arithmetic the box does not change the height, but verify it in DevTools. The 💡 corner (x 280-344, y 96-160) is clear of the frames (y 16-72) and the label under frame 2 (x about 230-254).
- H5 is not committed. `git status` still shows the H4 files as untracked or modified, and `.clinerules` as modified (as the H4 entry said), so the H4 commit may be missing. Check this before committing H5.
