# 5c. LLD: API routes and prompts

## 5c.1 Shared line code (`src/lib/lines/`)

Pure TypeScript, imported by the browser, the server and the scripts.

```ts
// keys.ts
export type LineKind = "oops" | "aha";
export interface LineContext {
  kind: LineKind;
  problem: Problem;
  mistakeId: LessonMistakeId | null;   // set for "oops", null for "aha"
}
export function isValidContext(ctx: LineContext): boolean;
// True when the problem is in usableProblems(lessonId), and either
// kind is "oops" and mistakeId is one of the lesson's mistakes,
// or kind is "aha" and mistakeId is null.
export function lineKey(ctx: LineContext): string;
// "oops|L2|forgotLeftover|8|6" or "aha|L2|-|8|6"

// validate.ts
export type RuleId = "length" | "words" | "characters" | "banned" | "numbers";
export type LineCheck = { ok: true; text: string } | { ok: false; rule: RuleId };
export function allowedNumbers(ctx: LineContext): number[];
export function numbersIn(text: string): number[] | null;
// null means the text holds a number word that is always rejected.
export function validateLine(raw: string, ctx: LineContext): LineCheck;
export function parseLineReply(content: string, ctx: LineContext):
  | { ok: true; text: string }
  | { ok: false; reason: "bad_shape" | "rejected" };
```

**`validateLine` steps, in this order.** The first failure is returned. On success, `text` is the cleaned-up line.

| # | Rule id | Check |
|---|---|---|
| 0 | — | Clean up: replace `’` with `'`, collapse each run of whitespace to one space, trim. |
| 1 | `length` | 1 to 80 characters |
| 2 | `words` | At most 12 words, splitting on spaces |
| 3 | `characters` | Matches `^[A-Za-z0-9 .,!?'-]+$` |
| 4 | `banned` | Holds no banned word, matched as a whole word, ignoring case |
| 5 | `numbers` | `numbersIn` is not null, and every number it returns is in `allowedNumbers(ctx)` |

**Banned words** (`BANNED_WORDS` in `validate.ts`): `stupid`, `dumb`, `idiot`, `bad`, `wrong`, `incorrect`, `fail`, `failed`, `failure`, `hate`, `kill`, `die`, `dead`, `hurt`, `ugly`, `loser`, `shut`, `damn`, `hell`, `god`.

**`numbersIn`**

- Each run of digits is one number.
- The words "two" to "twenty" count as 2 to 20, ignoring case.
- "one" and "zero" are ignored, because "one" is also an ordinary word ("one more").
- If the text holds "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred" or "thousand", the result is `null` and the line is rejected. Larger numbers must be written as digits.

**`allowedNumbers`**

| Kind | Allowed numbers |
|---|---|
| `oops` | 1, `a`, `b`, `applyMistake(mistakeId, problem)`, and every number written in `mistakeDetail(mistakeId, problem)` (see 5c.6) |
| `aha` | 1, `a`, `b`, `correctAnswer(problem)`, and from `strategySteps(problem)`: `first`, `stepOne`, `stepTwo` when it is above 0, and every number in `trail` |

Examples, sorted: "oops" for 8+6 with `forgotLeftover` is 1, 2, 4, 6, 8, 10. "aha" for 8+6 is 1, 2, 4, 6, 8, 10, 14. The longest list in the home lessons has 7 numbers **[checked]**.

**Known limit: the "oops" list does not always exclude the correct answer.** It holds the correct answer for 12 of the 108 "oops" lines in the home pack, all in `L3` **[checked]**:

- 8 lines where the answer equals `b` (12−6, 14−7, 16−8, 18−9, for both mistakes). `b` is on screen anyway.
- 4 `stoppedAtTen` lines where the answer equals the second take-away (11−6, 12−7, 13−8, 14−9).

This is accepted. The prompt still tells the model not to say the right answer, and the pack is read by a person.

**`parseLineReply`**

1. Take the text from the first `{` to the last `}`. If there is none, or `JSON.parse` throws, or the result does not match `z.object({ text: z.string() })`, return `bad_shape`.
2. Run `validateLine`. On failure return `rejected`.

**Fallback lines (`fallbacks.ts`)**

```ts
export const STUCK_LINE = "Oops! I stuck the numbers together!";
export const OOPS_FALLBACK: Record<LessonMistakeId, string>;
export const AHA_FALLBACK: Record<LessonId, string>;
export function fallbackLine(ctx: LineContext): string;
```

| Key | Line |
|---|---|
| `countStart` | Oops! I counted the number I started on! |
| `countExtra` | Oops! I hopped one time too many! |
| `forgotLeftover` | Oops! I made ten and forgot the rest! |
| `addedWhole` | Oops! I made ten, then added too many! |
| `smallerFromBigger` | Oops! I took the little number from the big one! |
| `stoppedAtTen` | Oops! I got to ten and stopped too soon! |
| `L1` (aha) | Start at the big number. Then hop on! |
| `L2` (aha) | Fill the ten first. Then add the rest! |
| `L3` (aha) | Take away to ten. Then take the rest! |

A test runs every fallback line through `validateLine` for every usable problem, so a fallback can never be a line the validators would reject.

## 5c.2 The LLM request (`src/lib/lines/prompts.ts`)

```ts
export const PROMPT_VERSION = 1;   // raise it whenever a prompt changes
export const LINE_SYSTEM_PROMPT: string;
export function buildLineUserPrompt(ctx: LineContext): string;
export function buildLineRequest(ctx: LineContext, model: string): object;
```

`buildLineRequest` returns exactly this body. This shape was sent to OpenRouter and worked **[checked]**:

```ts
{
  model,
  messages: [
    { role: "system", content: LINE_SYSTEM_PROMPT },
    { role: "user", content: buildLineUserPrompt(ctx) },
  ],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "pip_line", strict: true,
      schema: { type: "object", properties: { text: { type: "string" } },
                required: ["text"], additionalProperties: false },
    },
  },
  max_tokens: 60,
  reasoning: { effort: "none" },
  provider: { require_parameters: true, data_collection: "deny" },
}
```

- **Do not send `temperature`.** The backup model does not list it as supported, and `require_parameters: true` would then find no endpoint.
- `reasoning` and `provider` are OpenRouter fields that the OpenAI SDK's types do not know. Pass the body as `body as unknown as ChatCompletionCreateParamsNonStreaming`. The SDK sends unknown fields unchanged **[checked in its readme]**.
- The JSON schema is written by hand, as above. Do not generate it from Zod.

## 5c.3 Server files (`src/lib/server/`)

```ts
// openrouter.ts
import "server-only";
import OpenAI from "openai";
export function getLlm(): { client: OpenAI; model: string } | null;
// Returns null if OPENROUTER_API_KEY or OPENROUTER_MODEL is missing or empty.
// Otherwise: new OpenAI({ apiKey, baseURL: "https://openrouter.ai/api/v1",
//                         timeout: 3000, maxRetries: 0 }), created once.
export const MAX_LLM_CALLS = 200;
export function takeBudget(): boolean;
// Counts calls in a module variable. Returns false once 200 have been taken.

// generateLine.ts
import "server-only";
export async function generateLine(ctx: LineContext): Promise<LineResponse>;
```

`generateLine` steps. It never throws.

1. `getLlm()` is null → fallback, reason `no_key`.
2. `takeBudget()` is false → fallback, reason `budget`.
3. Call `client.chat.completions.create(buildLineRequest(ctx, model))` inside `try`.
   - Caught error is an `APIConnectionTimeoutError` → fallback, reason `timeout`.
   - Any other caught error → fallback, reason `upstream_error`.
4. `parseLineReply(content ?? "", ctx)` fails → fallback, with its reason (`bad_shape` or `rejected`).
5. Otherwise return `{ text, source: "llm", ms }`.

"Fallback" means `{ text: fallbackLine(ctx), source: "fallback", reason, ms }`. `ms` is the time spent in this function. Each fallback writes one `console.warn("[line]", reason, lineKey(ctx))`. Nothing else is logged.

`server-only` throws when imported outside Next.js, so **scripts must not import from `src/lib/server/`**. `scripts/generate-lines.ts` creates its own `OpenAI` client with a 20000 ms timeout and reuses `buildLineRequest` and `parseLineReply`.

## 5c.4 `POST /api/line` (`src/app/api/line/route.ts`)

Schemas live in `src/lib/lines/schemas.ts`:

```ts
export const LineRequestSchema = z.object({
  kind: z.enum(["oops", "aha"]),
  lessonId: LessonIdSchema,
  mistakeId: LessonMistakeIdSchema.nullable(),   // from lib/engine/events; "stuck" is rejected
  a: z.number().int().min(1).max(18),
  b: z.number().int().min(1).max(9),
});
export const LineResponseSchema = z.object({
  text: z.string().min(1).max(80),
  source: z.enum(["llm", "fallback"]),
  reason: z.enum(["no_key", "timeout", "upstream_error",
                  "bad_shape", "rejected", "budget"]).optional(),
  ms: z.number().int().nonnegative(),
});
export type LineResponse = z.infer<typeof LineResponseSchema>;
```

Handler steps:

1. Read the body with `await request.json()` inside `try`. On a throw, or if `LineRequestSchema.safeParse` fails, return **400** `{ "error": "bad_request" }`.
2. Build the `LineContext`. If `isValidContext(ctx)` is false, return **400** `{ "error": "bad_request" }`. This rejects a problem outside the lesson's space and a mistake from another lesson.
3. Return **200** with `await generateLine(ctx)`.

The route exports only `POST`. It sets no cache headers and reads no cookies.

## 5c.5 Client resolver (`src/lib/lines/resolve.ts`)

```ts
export type LineSource = "fixed" | "pack" | "cache" | "llm" | "fallback";
export interface LineResult { text: string; source: LineSource; }
import type { ResolveFlags } from "@/lib/flags";   // { llm: boolean; pack: boolean }
export function lookupLine(ctx: LineContext, flags: ResolveFlags): LineResult | null;
// Synchronous. Checks the pack (unless flags.pack is false), then the cache.
export async function resolveLine(ctx: LineContext, flags: ResolveFlags,
                                  signal: AbortSignal): Promise<LineResult>;
```

`resolveLine` steps. It never throws.

1. `lookupLine` returns a line → return it.
2. `flags.llm` is false → return the fallback.
3. `fetch("/api/line", { method: "POST", body, signal })`, raced against a 3500 ms timer.
4. If the response is 200, passes `LineResponseSchema`, has `source: "llm"`, **and passes `validateLine` again in the browser** → save it to the cache and return it.
5. In every other case → return `{ text: fallbackLine(ctx), source: "fallback" }`.

**Pack file** (`src/data/lines.json`), imported statically:

```json
{ "promptVersion": 1, "model": "", "generatedAt": "", "lines": {} }
```

`lines` maps `lineKey` to text. The file is committed empty first, so the app runs before any line is generated. A pack whose `promptVersion` differs from `PROMPT_VERSION` is treated as empty.

## 5c.6 Prompt templates for Pip's lines

Two pure helpers supply the per-problem text. Both are also used by `allowedNumbers`.

```ts
// src/lib/math/mistakes.ts
export function mistakeDetail(mistakeId: LessonMistakeId, p: Problem): string;
// src/lib/math/strategy.ts
export function strategyDetail(p: Problem): string;
```

In the templates below: `big` and `small` are the larger and smaller of `a` and `b`; `s1` and `s2` are `stepOne` and `stepTwo` from `strategySteps`; `w` is Pip's wrong answer; `c` is the correct answer.

| `mistakeDetail` | Template |
|---|---|
| `countStart` | `said {big} for the first hop, so landed on {w}, one hop short` |
| `countExtra` | `hopped {small + 1} times instead of {small} and landed on {w}` |
| `forgotLeftover` | `used {s1} of the {b} to make 10, then forgot the {s2} left over` |
| `addedWhole` | `made 10, then added all {b} instead of the {s2} left over, and got {w}` |
| `smallerFromBigger` | `in the ones, took {s1} from {b} instead of taking {b} from {a}, and got {w}` |
| `stoppedAtTen` | `took away {s1} to get to 10, then forgot to take away {s2} more` |

| `strategyDetail` | Template |
|---|---|
| `L1` | `start at {s.first}, hop {s1} times, land on {c}` |
| `L2` | `{a} and {s1} make 10, then {s2} more makes {c}` |
| `L3` | `take away {s1} to reach 10, then {s2} more, and {c} are left` |

The fallback lines and templates for Groups are in `07`, section 7.5.

**System prompt** (`LINE_SYSTEM_PROMPT`, the same for both kinds):

```text
You write one short line for Pip, a small friendly robot who is learning math.
Pip is talking to a 6-year-old child who is helping Pip.

Rules:
- One or two very short sentences. At most 10 words in total.
- Use easy words a 6-year-old knows.
- Pip says "I". Pip is cheerful, never sad or scared.
- Never say the child made a mistake. Never use these words: wrong, bad, fail, dumb, stupid.
- Use only the numbers you are told you may use. Write numbers as digits.
- No emoji, no quote marks, no names, no questions.
- Reply with JSON only: {"text": "..."}
```

The prompt asks for 10 words and the validator allows 12. The gap is deliberate: the model often runs one or two words over. Do not make them equal.

**User prompt, kind `oops`:**

```text
Lesson: {lesson.name}. Problem: {a} {op} {b}.
Pip answered {w}. That is a mistake.
What Pip did: {mistakeDetail}.
Write what Pip says when Pip sees the mistake. Start with "Oops!".
Say only what Pip did. Do not say the right answer. Do not say how to fix it.
You may use only these numbers: {allowed}.
```

**User prompt, kind `aha`:**

```text
Lesson: {lesson.name}. Problem: {a} {op} {b}. The right answer is {c}.
The trick: {lesson.strategy}.
Steps for this problem: {strategyDetail}.
Write what Pip says to show the trick for this problem. Do not start with "Oops".
You may use only these numbers: {allowed}.
```

- `{op}` is `+` or `-`, as stored in `Lesson.op`. Groups adds `x` on the call.
- `{allowed}` is `allowedNumbers(ctx)` sorted from small to large and joined with `", "`.
- Output schema: `{ "text": string }` (see 5c.2). Validation: `validateLine`. Fallback: `fallbackLine(ctx)`.

**Measured on 2026-12-17** with these templates and `google/gemini-2.5-flash-lite`: 16 problems (4 per lesson) × 3 lines = 48 entries, up to 3 tries each.

| Result | Count |
|---|---|
| Passed every validator on try 1 | 46 of 48 |
| Passed within 3 tries | 48 of 48 (50 calls in total) |
| First-try failures | 2, both over the 12-word limit |

Read these numbers with three limits in mind:

1. **The prompts were tuned on the test set.** Three prompt versions were tried over four runs, on overlapping sets of 12 to 16 problems. Expect a lower rate on the full pack. Four of the sample problems were Groups problems, a lesson that is now added on the call.
2. **The validator changed too.** The run before this one passed 41 of 48 entries on try 1. Between versions, 1 and the numbers in `mistakeDetail` were added to the allowed list, which removes some rejections by itself. The gain is not all from better prompts.
3. **Passing is not the same as correct.** Of the 48 accepted lines, I judged at least 3 to be false or garbled:
   - `stoppedAtTen`, 14 − 7: "Oops! I took away 4. Then I took away 3." This describes the right method, not the mistake.
   - `addedInstead`, 6 × 7: "Oops! I put 6 and 7 together. 7 is 13."
   - `countStart`, 3 + 6: "Oops! I hopped 6. I landed on 8."

Limit 3 is why the pack must be read by a person before it is committed, and why a run-time LLM line is the last resort before the fallback.

## 5c.7 `POST /api/brief` (live extension, not built at home)

Specified here so the live task needs no design decisions. New files: `src/lib/brief/brief.ts` (pure), `src/lib/server/generateBrief.ts` and `src/app/api/brief/route.ts`.

```ts
// src/lib/brief/brief.ts
const Count = z.number().int().min(0).max(9999);
export const BriefRequestSchema = z.object({
  lessons: z.array(z.object({
    lessonId: LessonIdSchema,
    roundsFinished: Count,
    bestCredit: z.number().int().min(0).max(10).nullable(),
    mastered: z.boolean(),
    rightShown: Count,
    falseAlarms: Count,
    mistakes: z.array(z.object({
      mistakeId: LessonMistakeIdSchema,
      shown: Count, fixed: Count, missed: Count, mayShare: z.boolean(),
    })).min(2).max(3),
  })).min(1).max(4),
});
export type BriefRequest = z.infer<typeof BriefRequestSchema>;
export const BriefResponseSchema = z.object({
  text: z.string().min(1).max(800),
  source: z.enum(["llm", "fallback"]),
  reason: /* the same six reasons as LineResponseSchema */.optional(),
  ms: z.number().int().nonnegative(),
});
export function toBriefRequest(stats: LessonStats[]): BriefRequest;
export function briefData(req: BriefRequest): string;
export function validateBrief(raw: string, req: BriefRequest): LineCheck;
export function fallbackBrief(req: BriefRequest): string;
export function buildBriefRequest(req: BriefRequest, model: string): object;
```

The request holds only ids, counts and booleans. Lesson names and mistake labels are looked up on the server, so no text from the browser reaches the prompt.

**`briefData`** writes one block per lesson (`yes`/`no` for the booleans; a null `bestCredit` is written as 0). A block has one `- Mistake` line for each of the lesson's mistakes. The template shows two:

```text
{name}: {roundsFinished} rounds finished, best score {bestCredit} of 10, mastered: {yes|no}. Pip was right {rightShown} times and the child said Oops by mistake {falseAlarms} times.
- Mistake '{label}': shown {shown}, fixed {fixed}, accepted as correct {missed}, flagged: {yes|no}
- Mistake '{label}': shown {shown}, fixed {fixed}, accepted as correct {missed}, flagged: {yes|no}
```

**System prompt:**

```text
You write a short note for a math tutor about one child's practice in a math game.
In the game a robot named Pip answers problems, sometimes with a planned mistake.
The child says if Pip is right, then fixes the mistake.
Rules: 2 or 3 sentences, at most 60 words. Plain, factual and kind.
Say which mistake the child accepted most often, if any, and what to practise first.
Use only numbers that appear in the data.
Do not guess about the child's ability, feelings, age or name. Reply with JSON only.
```

**User prompt:** `Data:` on the first line, then `briefData(req)`.

**Request body:** as in 5c.2, with `json_schema.name` set to `"tutor_brief"` and `max_tokens: 200`.

**`validateBrief`**, in this order: the same clean-up as `validateLine`; 1–600 characters; at most 80 words; matches `^[A-Za-z0-9 .,!?'():;-]+$`; no banned word; every run of digits is 10 or a number that appears in the request (a count or a best score). Number words are not checked here.

**`fallbackBrief`** joins one part per lesson with a space. Each part is `{name}: {roundsFinished} rounds, best {bestCredit} of 10.` followed by:

- ` Accepted '{label}' as correct {missed} of {shown} times. Practise this first.` for the mistake with the most misses, if that is above 0. On a tie, the lesson's first mistake.
- ` No mistake was accepted as correct.` otherwise.

**Handler and `generateBrief`:** the same steps and reasons as `/api/line` and `generateLine` (5c.3, 5c.4), using `validateBrief` and `fallbackBrief`.

**Measured on 2026-12-17:** 3 calls with one lesson of data took 1132, 1144 and 1282 ms, with 218 input tokens and 48–69 output tokens. By inspection, all three used only numbers from the data and stayed under 60 words. `validateBrief` itself has not been run, because it is not written yet.

## 5c.8 Offline scripts (`scripts/`)

Both scripts import from `src/lib/` with relative paths. Neither imports from `src/lib/server/`.

**`scripts/generate-lines.ts`** (`npm run gen:lines`)

1. Read `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` from the environment. If either is missing, print a message and exit with code 1.
2. Create `new OpenAI({ apiKey, baseURL: "https://openrouter.ai/api/v1", timeout: 20000, maxRetries: 0 })`.
3. Read `src/data/lines.json`. If its `promptVersion` equals `PROMPT_VERSION`, keep its lines. Otherwise start from no lines.
4. Build the list of contexts: for every lesson in `PLAYABLE_LESSONS` and every usable problem, one "oops" context per lesson mistake and one "aha" context. Skip a context whose key already has a line.
5. Work through the list **8 at a time**. For each context, call the LLM with `buildLineRequest` up to **3 times**, stopping at the first reply that passes `parseLineReply`. Any thrown error counts as a failed try.
6. Write the file with keys sorted, `model` set, and `generatedAt` set to the current ISO time.
7. Print: entries wanted, already present, newly written, and the key of each entry that failed 3 times. Exit with code 0 even when some failed. Those entries use the fallback at run time.

The script can be rerun safely. It only fills gaps.

**`scripts/eval-lines.ts`** (`npm run eval:lines`)

1. Read `src/data/lines.json` with `fs`.
2. For every expected context, look up its line. Count it as **missing**, or run `validateLine` and count **pass** or **fail** by rule.
3. Report keys in the file that match no expected context as **unknown**.
4. Report any text used by 4 or more keys as **repeated**. Repeats are printed, not failed.
5. Print one summary line, for example `162 expected · 160 pass · 0 fail · 2 missing · 0 unknown`, then the details.
6. Exit with code 1 if any line fails or any key is unknown. Missing lines do not fail the run.

`eval:lines` needs no API key and no network. It is the check to run before every commit of the pack.
