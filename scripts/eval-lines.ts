// npm run eval:lines — checks src/data/lines.json (05c, section 5c.8).
// Needs no API key and no network. Run it before every commit of the pack.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { isValidContext, lineKey } from "../src/lib/lines/keys";
import type { LineContext } from "../src/lib/lines/keys";
import { PROMPT_VERSION } from "../src/lib/lines/prompts";
import { validateLine } from "../src/lib/lines/validate";
import type { RuleId } from "../src/lib/lines/validate";
import { LESSONS, PLAYABLE_LESSONS } from "../src/lib/math/lessons";
import { usableProblems } from "../src/lib/math/problems";

const PACK_PATH = join(process.cwd(), "src", "data", "lines.json");
const REPEAT_LIMIT = 4;

interface Pack {
  promptVersion: number;
  model: string;
  generatedAt: string;
  lines: Record<string, string>;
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

function main(): void {
  const pack = JSON.parse(readFileSync(PACK_PATH, "utf8")) as Pack;
  const lines = pack.lines ?? {};

  const expected = expectedContexts();
  const expectedKeys = new Set(expected.map(lineKey));

  let pass = 0;
  const missing: string[] = [];
  const failed: { key: string; rule: RuleId; text: string }[] = [];
  const failByRule: Record<RuleId, number> = { length: 0, words: 0, characters: 0, banned: 0, numbers: 0 };

  for (const ctx of expected) {
    const key = lineKey(ctx);
    const text = lines[key];
    if (text === undefined) {
      missing.push(key);
      continue;
    }
    const check = validateLine(text, ctx);
    if (check.ok) {
      pass += 1;
    } else {
      failByRule[check.rule] += 1;
      failed.push({ key, rule: check.rule, text });
    }
  }

  const unknown = Object.keys(lines).filter((key) => !expectedKeys.has(key));

  const byText = new Map<string, string[]>();
  for (const [key, text] of Object.entries(lines)) {
    byText.set(text, [...(byText.get(text) ?? []), key]);
  }
  const repeated = [...byText.entries()].filter(([, keys]) => keys.length >= REPEAT_LIMIT);

  const versionOk = pack.promptVersion === PROMPT_VERSION;

  console.log(
    `${expected.length} expected · ${pass} pass · ${failed.length} fail · ${missing.length} missing · ${unknown.length} unknown`,
  );
  console.log(
    "fail by rule: " +
      Object.entries(failByRule)
        .map(([rule, n]) => `${rule} ${n}`)
        .join(" · "),
  );
  console.log(`model ${pack.model || "(none)"} · generated ${pack.generatedAt || "(never)"}`);
  if (!versionOk) {
    console.log(
      `promptVersion ${pack.promptVersion} does not match PROMPT_VERSION ${PROMPT_VERSION}: the app treats this pack as empty.`,
    );
  }
  if (failed.length > 0) {
    console.log("\nFailed:");
    for (const f of failed) console.log(`  [${f.rule}] ${f.key}: ${f.text}`);
  }
  if (unknown.length > 0) {
    console.log("\nUnknown keys:");
    for (const key of unknown) console.log(`  ${key}`);
  }
  if (repeated.length > 0) {
    console.log(`\nRepeated (used by ${REPEAT_LIMIT} or more keys, not a failure):`);
    for (const [text, keys] of repeated) console.log(`  ${keys.length}× ${text}`);
  }
  if (missing.length > 0) {
    console.log("\nMissing (these use the fallback line, not a failure):");
    for (const key of missing) console.log(`  ${key}`);
  }

  if (failed.length > 0 || unknown.length > 0) process.exit(1);
}

main();
