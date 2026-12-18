# 8. Assumptions and open questions

## 8.1 What was checked, and what was not

**Checked on this machine on 2026-12-17**

- The setup commands in `05a`. On the fresh scaffold with all packages installed, `tsc`, `vitest` and `next build` each exited with code 0.
- The Vitest config in `06`, task H1, and `tsx --env-file` with a relative import.
- The Zod schemas in `05b`, with lesson and mistake ids derived from the lists in `types.ts`, compile in strict mode under TypeScript 5.9.3.
- Adding the Groups ids to those lists makes the compiler name the records that lack them. This was run on two records. A stored Make ten event still parses afterwards.
- The LLM request shape, against four models (`04`, section 4.8).
- The line prompts, on 48 entries, and the brief prompt, on 3 calls (`05c`).
- Every catalog number, problem count, allowed-number list and contrast ratio, by script.
- The citations, against each paper's ERIC record (`03`, section 3.8).

**Not checked**

- **No app code exists.** No component, hook, route or engine function has been written or run.
- Every time estimate in `06` and `07`. No live task has been tried.
- The full 162-line pack run.
- The layout. The 616 px height budget in `02` is arithmetic, not a browser measurement.
- Read aloud, in any browser. It is now in the required build, so task H9 is its first real test.
- That X2 takes about 20 minutes, and that the eleven tables it lists are all the compiler names.
- The error class `APIConnectionTimeoutError`. The name is from the SDK's readme.
- The backup model with `data_collection: "deny"`. Its one test call did not send that field.
- The full text of the papers. Only abstracts and grade tags were read.

## 8.2 Assumptions

| # | Assumption | If it is wrong |
|---|---|---|
| A1 | `/api/line` replaces the hint route, as you decided. Nothing is ported from the old file. | — |
| A2 | The key works on the day of the call. It expires at 2026-12-21 16:29 UTC. | The app still plays. The live model demos show fallbacks only. |
| A3 | The demo runs locally in Chrome's device view. Nothing is deployed. | A hosted copy needs the two environment variables set on the host. That is not planned here. |
| A4 | `google/gemini-2.5-flash-lite` stays available. | Set `OPENROUTER_MODEL=anthropic/claude-haiku-5.5`. If that finds no endpoint, remove `data_collection` from the request. |
| A5 | One child per device, English only. | Profiles and other languages are not designed. |
| A6 | The demo browser has an English voice for read aloud. | The 🔊 button is hidden and Pip's lines are text only. |

## 8.3 Where this design departs from your prompt

| Your prompt | This design | Why |
|---|---|---|
| A grade picker showing K–5, with grades 1–3 playable | Lesson cards with grade badges and one locked card. Grades 1–2 are playable at home. | One tap fewer, and no screen that is mostly "coming soon" |
| One grade 3 multiplication lesson in the prototype | Added on the call, as live task X2 | Your decision. It shows that a lesson is data plus one drawing. |
| Each live extension takes 10–15 minutes | X2 is about 20 minutes, by my estimate | It is a whole lesson: 5 ids, 11 table entries and one drawing |
| Mastery is 8 of 10 verdicts right | Credit needs a correct fix, plus 2 fixed catches of each mistake | A two-button verdict can be guessed |
| `7+5=75` as a Make ten mistake | Tutorial item only. Replaced by "adds the whole second number". | Children do not make that mistake, so it diagnoses nothing |
| Multiplication "one group short (36)" | 35 | 5 × 7 is 35 |
| The child fixes the answer using the visual | The child types the answer. The visual explains in steps. | No dragging: less build risk on touch screens |
| Count on in the prototype | Stretch task S1 | Your decision. It alone needs the number line. |
| Adapt the existing hint route | `/api/line` replaces it | Your decision |
| Latest TypeScript and Tailwind | The scaffold's versions: 5.9.3 and 4.3.3 | That combination is the one that was tested |

## 8.4 Still open

Your review decisions are recorded in `00`, section 0.6. These points remain.

1. **What else is spending this key?** Its usage went from $2.48 to $41.18 on 2026-12-17, during the session that wrote and revised these documents. My test calls account for under one cent of the rise. About $159 of the $200 is left. Usage rose by $0.23 in 25 seconds while I made no call. The likeliest cause is that the coding agent itself is billed to this key, but I could not confirm it: the key is not allowed to read the activity log. If that is the cause, building the app with agents on this key will spend the budget much faster than the app does.
2. **OpenAI blocks this key's organisation.** Its reply was "this user has been blocked for a previous policy violation". I did not look into the cause. Google and Anthropic models work.
3. **X2 is longer than the target.** About 20 minutes against 10–15. It can stop after step 1 (8 minutes), when Groups is already playable with the model's lines and an empty visual box.
4. **The plan still has almost no slack.** Swapping Groups for read aloud changed the home total from 5 h 55 min to 5 h 50 min, by my estimates. The cut order is in `06`, section 6.2.
