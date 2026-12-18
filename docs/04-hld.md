# 4. High-level design

## 4.1 Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React screens: Home, Play, Grown-ups"]
    ENG["Pure engine: lib/math and lib/engine"]
    LOG[("localStorage: event log, settings, line cache")]
    PACK["Static line pack: lines.json"]
    RES["Line resolver: pack, cache, API, fallback"]
    TTS["speechSynthesis"]
  end
  subgraph Server["Next.js route handlers"]
    LINE["POST /api/line"]
    BRIEF["POST /api/brief (live extension)"]
    VAL["Zod schemas and line validators"]
    CLIENT["OpenRouter client: server-only, 3 s timeout, 0 retries"]
  end
  subgraph Offline["Offline, run by hand"]
    GEN["scripts/generate-lines.ts"]
    EVAL["scripts/eval-lines.ts"]
  end
  OR[("OpenRouter")]

  UI --> ENG
  UI --> LOG
  ENG --> LOG
  UI --> RES
  RES --> PACK
  RES --> LOG
  RES -->|miss only| LINE
  UI --> TTS
  UI -.->|stats only| BRIEF
  LINE --> VAL
  BRIEF --> VAL
  VAL --> CLIENT
  CLIENT --> OR
  GEN -->|own client, same prompts and validators| OR
  GEN --> PACK
  EVAL --> PACK
```

## 4.2 Client and server boundary

| Runs in the browser | Runs on the server |
|---|---|
| Problem generation, Pip's answers, answer checking | Nothing about correctness |
| Round planning, credit, mastery, weights, stats | — |
| The event log and all storage | No storage at all. The server is stateless. |
| Line lookup in the pack and the cache | The LLM call, with the API key |
| Fallback lines | Validation of LLM output, and the same fallback lines |

- The server exists for one reason: to keep the API key off the client.
- The pure engine (`src/lib/math`, `src/lib/engine`) and the validators (`src/lib/lines`) are plain TypeScript with no browser or Node imports, so the browser, the server and the scripts all import the same code.
- The server **recomputes** the correct answer and Pip's answer from the lesson id, mistake id and operands. It never accepts those numbers from the client.

## 4.3 Data flow for one item

```mermaid
sequenceDiagram
  participant C as Child
  participant UI as Play screen
  participant E as Engine
  participant L as Event log
  participant R as Line resolver
  participant S as /api/line
  UI->>E: planRound(lesson, events, rng)
  E-->>UI: 10 planned items
  UI->>L: append item_shown
  C->>UI: taps Oops!
  UI->>L: append verdict
  UI->>R: getLine(oops, item)
  alt in pack or cache
    R-->>UI: line (0 ms)
  else miss
    R->>S: POST lessonId, mistakeId, a, b, kind
    S-->>R: validated line, or fallback
    R->>L: save line to cache (LLM lines only)
    R-->>UI: line (at most 3500 ms)
  end
  C->>UI: types the answer
  UI->>E: checkAnswer(problem, value)
  UI->>L: append fix_try, then item_done
  UI->>E: computeMastery(events)
```

The number pad and all buttons stay live while a line is loading. A line that arrives after the child has moved to the next item is discarded.

## 4.4 LLM integration points

| # | Where | When it runs | Input | Output | If it fails |
|---|---|---|---|---|---|
| 1 | `scripts/generate-lines.ts` | By hand, at home | Every usable (problem, mistake) pair | `src/data/lines.json`, reviewed by a human | The script reports the failures. Missing lines fall through to point 2 at run time. |
| 2 | `POST /api/line` | At run time, only when the pack and the cache have no line | lesson id, mistake id, a, b, kind | One line of at most 80 characters | The fixed fallback line for that mistake |
| 3 | `POST /api/brief` (live extension) | When a grown-up taps "Write tutor brief" | Counts per mistake, no free text | 2–3 sentences for the tutor | A brief built from a fixed template and the same counts |

There are no other LLM calls. The LLM never sees or produces a number that the app uses for checking.

## 4.5 Caching

The space is small. The two lessons playable at home have 54 problems × 3 lines = **162 lines**. So lines are written ahead of time and the LLM is rarely called while a child plays.

A line is looked up in this order. The first hit wins.

| Step | Source | Latency | Notes |
|---|---|---|---|
| 1 | Fixed copy | 0 ms | Used for `stuck`, misses, false alarms and wrong tries. Never generated. |
| 2 | Static pack `src/data/lines.json` | 0 ms | Generated offline, validated, read by a human, committed to git. |
| 3 | Line cache in `localStorage` | 0 ms | Holds LLM lines from step 4. At most 300 entries; the oldest is dropped first. |
| 4 | `POST /api/line` | up to 3500 ms | Skipped when `?llm=off` is set. |
| 5 | Fallback line for the mistake | 0 ms | Always exists. |

- Cache key: `kind|lessonId|mistakeId|a|b`, for example `oops|L2|forgotLeftover|8|6`. For "aha" lines the mistake part is `-`.
- Fallback lines are never cached, so a later visit can still get a better line.
- The pack and the cache hold a `promptVersion`. Lines from another version are ignored.
- **Demo switch:** `?pack=off` skips step 2, so the live LLM path can be shown on the call.

**Offline pipeline** (`npm run gen:lines`, then `npm run eval:lines`):

1. For each pack entry, call the LLM up to 3 times until a line passes every validator.
2. Write passing lines to `src/data/lines.json`. Print the entries that failed 3 times.
3. `eval:lines` reruns every validator over the pack and prints the pass rate and any duplicates. It exits with code 1 if any line fails.
4. A human reads the whole file once before committing. The home pack is 162 short lines.

## 4.6 Failure modes

`/api/line` answers **200 with a usable line** in every case below except a bad request. The response says where the line came from.

| Failure | What the app does | `reason` in the response |
|---|---|---|
| No `OPENROUTER_API_KEY` or no `OPENROUTER_MODEL` | Fallback line, no network call | `no_key` |
| LLM call takes longer than 3000 ms | Abort, fallback line | `timeout` |
| OpenRouter returns 4xx or 5xx (bad key, expired key, 403, 429) | Fallback line | `upstream_error` |
| Reply is not JSON, or fails the Zod schema | Fallback line | `bad_shape` |
| Line fails a validator (digits, banned word, length) | Fallback line | `rejected` |
| More than 200 LLM calls since the server started | Fallback line, no network call | `budget` |
| Request body fails its Zod schema | 400 with `{ error }` | — |
| Browser cannot reach the server, or waits 3500 ms | The client uses its own copy of the fallback line | — |
| `?llm=off` | The client never calls the API | — |
| `localStorage` is blocked or full | Events are kept in memory for this visit. Play continues. | — |
| Stored data fails its schema | It is discarded and the app starts empty | — |
| No `speechSynthesis` | The 🔊 button is hidden | — |

There are no retries anywhere. A slow line is never worth making a child wait.

## 4.7 Safety and privacy

**What leaves the device:** only `{ lessonId, mistakeId, a, b, kind }` to `/api/line`, and counts per mistake to `/api/brief`. Nothing else.

- The app never asks for a name, age, email or photo. There is no text field anywhere.
- No analytics, no cookies, no third-party scripts and no web fonts.
- Progress lives in `localStorage` on the device and is erased by "Reset progress".
- Collecting no personal information is the simplest position under US children's privacy law (COPPA). This is a design note, not legal advice.

**Why prompt injection cannot happen:** no text written by a user ever reaches a prompt. The prompt is built from two enum values and two small integers that the server has validated.

**Guards on LLM text** (all in `src/lib/lines/validate.ts`, used by the server and by the offline scripts):

| Guard | Rule |
|---|---|
| Length | 1–80 characters and at most 12 words |
| Characters | Letters, digits, spaces and `. , ! ? ' -` only. This blocks links, markup and emoji. |
| Numbers, "oops" line | May contain only 1, `a`, `b`, Pip's wrong answer and the numbers that describe the mistake (for 8+6 with `forgotLeftover`: 2, 4, 10). Any other number is rejected. This keeps the correct answer out of 96 of the 108 "oops" lines in the home pack. In the other 12 it equals `b` or a step number (see `05c`, section 5c.1). |
| Numbers, "aha" line | May contain only `a`, `b`, the correct answer and the strategy's step numbers (for 8+6: 2, 4, 10). Any other number is rejected. |
| Number words | "two" to "twenty" are read as numbers and checked by the same rules. "one" is exempt because it is also an ordinary word ("one more"). |
| Banned words | A fixed list: insults ("stupid", "dumb", "bad", "wrong", "fail") and anything unsafe for children. |

**Speech:** read-aloud prefers a voice with `localService === true`, so Pip's lines are spoken on the device. If none exists, the browser's default voice is used.

**The key:** read only in `src/lib/server/openrouter.ts`, which starts with `import "server-only"`. `.env.local` is in `.gitignore`. A unit test fails if the string `OPENROUTER_API_KEY` appears in any file outside `src/lib/server/` and `scripts/`.

## 4.8 Latency and cost budgets

Measured on 2026-12-17 with `google/gemini-2.5-flash-lite`, structured output, 5 calls: **977, 982, 998, 1291 and 1302 ms**. The three calls with token counts recorded used 54 input tokens and 19–24 output tokens. Five calls is a small sample.

A larger sample came from testing the line prompts (`05c`, section 5c.6): 204 calls in four runs, sent 16 to 48 at a time, across three prompt versions. Batch medians ran from 1068 to 1509 ms. The slowest call took 2023 ms, so none reached the 3000 ms limit. The first batch averaged 260 input and 21 output tokens per call.

**Models tried with the same request [checked]:**

| Model | Result |
|---|---|
| `google/gemini-2.5-flash-lite` | Works. This is the default. |
| `anthropic/claude-haiku-5.5` | Works (1321 ms, 1 call). This is the backup. |
| `openai/gpt-6-luna` | **Blocked.** OpenAI returns 403: "this user has been blocked for a previous policy violation". Do not use OpenAI models with this key. |
| `mistralai/mistral-small-3.2-24b-instruct` | 404: no endpoint supports the request's parameters. |

**A limit of the validators:** one of the five test lines was "I counted ten and have no dots left!". It passes every guard but says the wrong thing. Validators check form and numbers, not meaning. This is why the pack is read by a human, and why run-time LLM lines are a last resort.

| Path | Budget |
|---|---|
| Line from fixed copy, pack or cache | 0 ms, no network |
| Line from the LLM | Typical about 1 s. Server abort at 3000 ms. Client gives up at 3500 ms. |
| Any tap to visible response | Under 100 ms. No tap ever waits on the network. |
| Pip "thinking" pause | 600 ms, fixed, purely for feel |

Prices **[checked]**: $0.10 per million input tokens, $0.40 per million output tokens. Costs below are estimates that assume about 300 input and 30 output tokens per call.

| Use | Calls | Estimated cost |
|---|---|---|
| One line | 1 | $0.00004 |
| Whole home pack, worst case of 3 tries each | 486 | $0.02 |
| Run-time cap per server start | 200 | $0.01 |
| One tutor brief (about 500 in, 150 out) | 1 | $0.0001 |

One line call was measured at **$0.0000132** (52 input and 20 output tokens) **[checked]**, which matches the listed prices.

**The key's budget is being spent by something other than this design.** On 2026-12-17 its usage rose from $2.48 to $41.18 while these documents were written and revised. The roughly 215 test calls made for them cost under one cent in total at the measured rate. Usage also rose by $0.23 in 25 seconds during which no test call was made. The cause was not established (see `08`, question 1). The app and its scripts need well under $1, but the $200 budget cannot be assumed to be free for them.

