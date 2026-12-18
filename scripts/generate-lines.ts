// npm run gen:lines — fills the gaps in src/data/lines.json (05c, section 5c.8).
// Offline only. It does not import from src/lib/server/, because server-only
// throws outside Next.js. The model writes words only: every number in a line
// is checked against allowedNumbers by validateLine (D1, D4).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import OpenAI from "openai";
import type { ChatCompletionCreateParamsNonStreaming } from "openai/resources/chat/completions";

import { isValidContext, lineKey } from "../src/lib/lines/keys";
import type { LineContext } from "../src/lib/lines/keys";
import { PROMPT_VERSION, buildLineRequest } from "../src/lib/lines/prompts";
import { parseLineReply, validateLine } from "../src/lib/lines/validate";
import type { RuleId } from "../src/lib/lines/validate";
import { LESSONS, PLAYABLE_LESSONS } from "../src/lib/math/lessons";
import { usableProblems } from "../src/lib/math/problems";

const PACK_PATH = join(process.cwd(), "src", "data", "lines.json");
const BASE_URL = "https://openrouter.ai/api/v1";
const TIMEOUT_MS = 20000;
const MAX_TRIES = 3;
const PARALLEL = 8;

interface Pack {
  promptVersion: number;
  model: string;
  generatedAt: string;
  lines: Record<string, string>;
}

// Why one try gave no line: a validator rule, a reply that is not
// {"text": string} ("bad_shape"), or a thrown error such as a timeout ("error").
type TryFailure = RuleId | "bad_shape" | "error";

interface Stats {
  calls: number;
  passed: number;
  failures: Record<TryFailure, number>;
  rejected: { key: string; failure: TryFailure; text: string }[];
}

// Every context the pack should hold, in a fixed order.
function expectedContexts(): LineContext[] {
  const out: LineContext[] = [];
  for (const lessonId of PLAYABLE_LESSONS) {
    for (const problem of usableProblems(lessonId)) {
      for (const mistakeId of LESSONS[lessonId].mistakeIds) {
        out.push({ kind: "oops", problem, mistakeId });
      }
      out.push({ kind: "aha", problem, mistakeId: null });
    }
  }
  return out.filter(isValidContext);
}

function readPack(): Pack | null {
  try {
    return JSON.parse(readFileSync(PACK_PATH, "utf8")) as Pack;
  } catch {
    return null;
  }
}

// parseLineReply says only "rejected". For the report, find the rule that
// failed, taking the same text from the first "{" to the last "}".
function rejectedRule(content: string, ctx: LineContext): { rule: TryFailure; text: string } {
  try {
    const json: unknown = JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
    const text = (json as { text: string }).text;
    const check = validateLine(text, ctx);
    return { rule: check.ok ? "bad_shape" : check.rule, text };
  } catch {
    return { rule: "bad_shape", text: content };
  }
}

// Up to 3 tries. Returns the first line that passes parseLineReply, or null.
async function generateOne(
  client: OpenAI,
  model: string,
  ctx: LineContext,
  stats: Stats,
): Promise<string | null> {
  const key = lineKey(ctx);
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    stats.calls += 1;
    let content: string;
    try {
      // reasoning and provider are OpenRouter fields the SDK's types do not know.
      const body = buildLineRequest(ctx, model) as unknown as ChatCompletionCreateParamsNonStreaming;
      const completion = await client.chat.completions.create(body);
      content = completion.choices[0]?.message?.content ?? "";
    } catch (error) {
      // Any thrown error counts as a failed try. The message never holds the key.
      stats.failures.error += 1;
      const message = error instanceof Error ? error.message : String(error);
      stats.rejected.push({ key, failure: "error", text: message.slice(0, 120) });
      continue;
    }
    const parsed = parseLineReply(content, ctx);
    if (parsed.ok) {
      stats.passed += 1;
      return parsed.text;
    }
    const { rule, text } =
      parsed.reason === "bad_shape"
        ? { rule: "bad_shape" as const, text: content }
        : rejectedRule(content, ctx);
    stats.failures[rule] += 1;
    stats.rejected.push({ key, failure: rule, text });
  }
  return null;
}

async function main(): Promise<void> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_MODEL?.trim();
  if (!apiKey || !model) {
    console.error("OPENROUTER_API_KEY and OPENROUTER_MODEL must be set in .env.local.");
    process.exit(1);
  }

  const client = new OpenAI({ apiKey, baseURL: BASE_URL, timeout: TIMEOUT_MS, maxRetries: 0 });

  // A pack written under another promptVersion is replaced, not merged.
  const existing = readPack();
  const lines: Record<string, string> =
    existing !== null && existing.promptVersion === PROMPT_VERSION ? { ...existing.lines } : {};

  const wanted = expectedContexts();
  const todo = wanted.filter((ctx) => lines[lineKey(ctx)] === undefined);
  const present = wanted.length - todo.length;

  console.log(`model ${model} · ${wanted.length} wanted · ${present} present · ${todo.length} to generate`);
  console.log(`at most ${todo.length * MAX_TRIES} calls, ${PARALLEL} at a time`);

  const stats: Stats = {
    calls: 0,
    passed: 0,
    failures: { length: 0, words: 0, characters: 0, banned: 0, numbers: 0, bad_shape: 0, error: 0 },
    rejected: [],
  };
  const failedKeys: string[] = [];
  let written = 0;

  // 8 workers take contexts from the list in order, so at most 8 calls run at once.
  let next = 0;
  async function worker(llmModel: string): Promise<void> {
    while (next < todo.length) {
      const ctx = todo[next];
      next += 1;
      const text = await generateOne(client, llmModel, ctx, stats);
      if (text === null) {
        failedKeys.push(lineKey(ctx));
      } else {
        lines[lineKey(ctx)] = text;
        written += 1;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, todo.length) }, () => worker(model)));

  const sorted: Record<string, string> = {};
  for (const key of Object.keys(lines).sort()) sorted[key] = lines[key];
  const pack: Pack = {
    promptVersion: PROMPT_VERSION,
    model,
    generatedAt: new Date().toISOString(),
    lines: sorted,
  };
  writeFileSync(PACK_PATH, `${JSON.stringify(pack, null, 2)}\n`, "utf8");

  console.log("");
  console.log(
    `${wanted.length} wanted · ${present} already present · ${written} newly written · ` +
      `${failedKeys.length} failed ${MAX_TRIES} times`,
  );
  console.log(`${stats.calls} calls · ${stats.passed} passed · ${stats.calls - stats.passed} rejected`);
  console.log(
    "rejected tries by rule: " +
      Object.entries(stats.failures)
        .map(([rule, n]) => `${rule} ${n}`)
        .join(" · "),
  );
  if (stats.rejected.length > 0) {
    console.log("\nRejected tries:");
    for (const r of stats.rejected) console.log(`  [${r.failure}] ${r.key}: ${r.text}`);
  }
  if (failedKeys.length > 0) {
    console.log(`\nFailed ${MAX_TRIES} times (these use the fallback line):`);
    for (const key of failedKeys.sort()) console.log(`  ${key}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

