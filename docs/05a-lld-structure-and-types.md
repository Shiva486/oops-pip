# 5a. LLD: structure and types

The LLD is split into four files: `05a` structure and types · `05b` functions, events and storage · `05c` API routes and prompts · `05d` components and tests.

## 5a.1 Project setup

The app lives in `e:\Code\oops-pip` (decision D16). Node 24.22.0 and npm 11.19.1 are installed **[checked]**.

**Setup commands.** This exact sequence was run in a temporary folder on 2026-12-17. Afterwards `npx tsc --noEmit`, `npx vitest run` and `npx next build` each exited with code 0 **[checked]**.

```powershell
Set-Location e:\Code
$env:CI = '1'
npx --yes create-next-app@16.5.3 oops-pip --ts --tailwind --app --src-dir --import-alias '@/*' --use-npm --no-linter --no-react-compiler --no-cache-components --no-agent-feedback --yes
Set-Location e:\Code\oops-pip
npm install zod@4.6.7 openai@7.77.0 server-only@0.0.1 canvas-confetti@1.9.4
npm install -D '@types/node@^24' vitest@5.1.2 tsx@4.23.16 '@types/canvas-confetti@1.9.0'
```

Versions this installs **[checked]**: next 16.5.3, react 19.3.1, react-dom 19.3.1, typescript 5.9.3, tailwindcss 4.3.3, @tailwindcss/turbopack 4.3.3, @types/node 24.19.5, zod 4.6.7, openai 7.77.0, server-only 0.0.1, canvas-confetti 1.9.4, vitest 5.1.2, tsx 4.23.16.

What the scaffold does that an agent may not expect:

- **TypeScript is 5.9.3**, not 7. Keep it.
- **Tailwind runs through a `@tailwindcss/turbopack` loader** set in `next.config.ts`. There is no PostCSS config. Do not edit `next.config.ts`.
- **It pins `@types/node@^20`.** Vitest 5.1.2 then fails to install with an `ERESOLVE` error. That is why the second install names `@types/node@^24`.
- **It writes `AGENTS.md`**, which says this Next.js version differs from older ones and points to the guides in `node_modules/next/dist/docs/`. Keep the file and follow it.
- **`.gitignore` already ignores `.env*`.**
- **It did not create a git repository** in the test run that checked for one. Run `git init` after it.
- npm prints a warning that `esbuild` has an install script not yet approved. Vitest still ran. Ignore the warning.

`package.json` scripts:

| Script | Command |
|---|---|
| `dev` | `next dev` |
| `build` | `next build` |
| `test` | `vitest run` |
| `gen:lines` | `tsx --env-file=.env.local scripts/generate-lines.ts` |
| `eval:lines` | `tsx scripts/eval-lines.ts` |

`.env.local` (git-ignored; copied from `e:\Code\.env.local`, with the model filled in):

```
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=google/gemini-2.5-flash-lite
```

## 5a.2 Folders and files

```
oops-pip/
├─ scripts/
│  ├─ generate-lines.ts        offline: build src/data/lines.json
│  └─ eval-lines.ts            offline: validate the pack, print pass rate
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx            html shell, page background, font stack
│  │  ├─ globals.css           Tailwind import, color variables, animations
│  │  ├─ page.tsx              Home
│  │  ├─ play/[lessonId]/page.tsx   reads params and flags, renders PlayScreen
│  │  ├─ grownups/page.tsx     Grown-ups
│  │  └─ api/
│  │     ├─ line/route.ts      POST /api/line
│  │     └─ brief/route.ts     POST /api/brief (live extension)
│  ├─ components/
│  │  ├─ PlayScreen.tsx        the item state machine ("use client")
│  │  ├─ Pip.tsx  SpeechBubble.tsx  Equation.tsx
│  │  ├─ VerdictButtons.tsx  NumberPad.tsx  ProgressDots.tsx
│  │  ├─ LessonCard.tsx  RoundEnd.tsx  DebugPanel.tsx
│  │  └─ visuals/
│  │     ├─ StrategyVisual.tsx picks DotGrid or NumberLine by lesson
│  │     ├─ DotGrid.tsx        ten-frames (the array is added on the call)
│  │     └─ NumberLine.tsx
│  ├─ hooks/
│  │  ├─ useEventLog.ts        load, append, clear
│  │  ├─ useLine.ts            resolves Pip's line for the current item
│  │  └─ useSpeech.ts          speechSynthesis wrapper
│  ├─ lib/
│  │  ├─ math/                 PURE. No React, Next, browser or Node imports.
│  │  │  ├─ types.ts  lessons.ts  mistakes.ts
│  │  │  ├─ problems.ts        problem spaces, correct answers, the filter
│  │  │  ├─ strategy.ts        step numbers for the visual and the validators
│  │  │  └─ rng.ts             seeded generator
│  │  ├─ engine/               PURE. Imports only from lib/math.
│  │  │  ├─ events.ts          event types and Zod schemas
│  │  │  ├─ derive.ts          events → item records
│  │  │  ├─ weights.ts  planRound.ts  mastery.ts  stats.ts
│  │  ├─ lines/                PURE. Shared by client, server and scripts.
│  │  │  ├─ keys.ts  fallbacks.ts  prompts.ts  schemas.ts  validate.ts
│  │  │  └─ resolve.ts         pack → cache → API → fallback (client only)
│  │  ├─ flags.ts              URL flags: seed, debug, llm, pack
│  │  ├─ brief/brief.ts        PURE. Live extension: tutor brief schemas, prompt, checks
│  │  ├─ storage/
│  │  │  ├─ storage.ts         safe localStorage read and write
│  │  │  └─ migrate.ts         versioned schema and migrations
│  │  └─ server/               SERVER ONLY. Each file starts with import "server-only".
│  │     ├─ openrouter.ts      the OpenAI SDK client
│  │     ├─ generateLine.ts    call, parse, validate, fall back
│  │     └─ generateBrief.ts   live extension
│  ├─ secrets.test.ts          checks the key name stays inside lib/server
│  └─ data/
│     └─ lines.json            the static line pack
└─ vitest.config.ts
```

Tests sit next to the code as `*.test.ts`. Only `lib/` is unit-tested. Import alias: `@/` maps to `src/`.

## 5a.3 Core types (`src/lib/math/types.ts`)

```ts
export const LESSON_IDS = ["L1", "L2", "L3"] as const;   // "G3" is added on the call (07, X2)
export type LessonId = (typeof LESSON_IDS)[number];
export type Op = "+" | "-";                 // "x" is added on the call
export type VisualKind = "numberLine" | "tenFrames";   // "array" is added on the call
export type VisualLevel = 0 | 1 | 2;

export const LESSON_MISTAKE_IDS = [
  "countStart", "countExtra", "forgotLeftover", "addedWhole",
  "smallerFromBigger", "stoppedAtTen",
] as const;   // the ONLY list of lesson mistake ids. Types and Zod enums derive from it.
export type LessonMistakeId = (typeof LESSON_MISTAKE_IDS)[number];
export type MistakeId = LessonMistakeId | "stuck";

export interface Problem { lessonId: LessonId; a: number; b: number; }

export interface Lesson {
  id: LessonId;
  name: string;            // "Make ten"
  grade: string;           // "Grade 1–2"
  icon: string;            // one emoji
  op: Op;
  visual: VisualKind;
  mistakeIds: readonly LessonMistakeId[];   // 2 per lesson today; 2 or 3 allowed
  strategy: string;        // the fixStrategy text from 03, section 3.3
}

export interface Mistake {
  id: MistakeId;
  lessonId: LessonId | "any";
  label: string;
  apply: (p: Problem) => number;
  explainIntent: string;
  fixStrategy: string;
}

export interface PlannedItem {
  index: number;               // 0–9
  problem: Problem;
  mistakeId: MistakeId | null; // null means Pip is right
  correctAnswer: number;
  shownAnswer: number;         // equals correctAnswer when mistakeId is null
}

export type Verdict = "yes" | "oops";
export type Outcome = "accept" | "catch" | "miss" | "falseAlarm";

export interface Rng {
  next(): number;                         // float in [0, 1)
  int(min: number, max: number): number;  // integer, both ends included
  pick<T>(items: readonly T[]): T;
  weighted<T>(items: readonly T[], weights: readonly number[]): T;
  shuffle<T>(items: readonly T[]): T[];   // returns a new array
}
```

The screen shows `-` as `−`. That mapping lives only in `Equation.tsx`. Multiplication is added on the call: `"x"` in data, shown as `×`.
