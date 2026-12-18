import { z } from "zod";

import type { LineContext } from "@/lib/lines/keys";
import { applyMistake, mistakeDetail } from "@/lib/math/mistakes";
import { correctAnswer } from "@/lib/math/problems";
import { strategySteps } from "@/lib/math/strategy";

export type RuleId = "length" | "words" | "characters" | "banned" | "numbers";
export type LineCheck = { ok: true; text: string } | { ok: false; rule: RuleId };

export const BANNED_WORDS: readonly string[] = [
  "stupid", "dumb", "idiot", "bad", "wrong", "incorrect", "fail", "failed",
  "failure", "hate", "kill", "die", "dead", "hurt", "ugly", "loser", "shut",
  "damn", "hell", "god",
];

const MAX_LENGTH = 80;
const MAX_WORDS = 12;
const ALLOWED_CHARACTERS = /^[A-Za-z0-9 .,!?'-]+$/;

// "two" to "twenty". "one" and "zero" are ignored on purpose.
const NUMBER_WORDS: Readonly<Record<string, number>> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};

// Number words that are always rejected: write larger numbers as digits.
const REJECTED_NUMBER_WORDS: readonly string[] = [
  "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
  "hundred", "thousand",
];

const BANNED_PATTERN = new RegExp(`\\b(?:${BANNED_WORDS.join("|")})\\b`, "i");

// Each run of digits is one number, and so is each word "two" to "twenty".
// null means the text holds a number word that is always rejected.
export function numbersIn(text: string): number[] | null {
  const found: { at: number; value: number }[] = [];
  for (const m of text.matchAll(/\d+/g)) {
    found.push({ at: m.index ?? 0, value: Number(m[0]) });
  }
  for (const m of text.matchAll(/[A-Za-z]+/g)) {
    const word = m[0].toLowerCase();
    if (REJECTED_NUMBER_WORDS.includes(word)) return null;
    if (word in NUMBER_WORDS) found.push({ at: m.index ?? 0, value: NUMBER_WORDS[word] });
  }
  return found.sort((x, y) => x.at - y.at).map((f) => f.value);
}

// The numbers a line may use, sorted from small to large, with no repeats.
export function allowedNumbers(ctx: LineContext): number[] {
  const { kind, problem, mistakeId } = ctx;
  const allowed = new Set<number>([1, problem.a, problem.b]);
  if (kind === "oops") {
    if (mistakeId !== null) {
      allowed.add(applyMistake(mistakeId, problem));
      for (const n of numbersIn(mistakeDetail(mistakeId, problem)) ?? []) allowed.add(n);
    }
  } else {
    const s = strategySteps(problem);
    allowed.add(correctAnswer(problem));
    allowed.add(s.first);
    allowed.add(s.stepOne);
    if (s.stepTwo > 0) allowed.add(s.stepTwo);
    for (const n of s.trail) allowed.add(n);
  }
  return [...allowed].sort((x, y) => x - y);
}

// The rules run in order. The first failure is returned.
export function validateLine(raw: string, ctx: LineContext): LineCheck {
  const text = raw.replace(/\u2019/g, "'").replace(/\s+/g, " ").trim();

  if (text.length < 1 || text.length > MAX_LENGTH) return { ok: false, rule: "length" };
  if (text.split(" ").length > MAX_WORDS) return { ok: false, rule: "words" };
  if (!ALLOWED_CHARACTERS.test(text)) return { ok: false, rule: "characters" };
  if (BANNED_PATTERN.test(text)) return { ok: false, rule: "banned" };

  const used = numbersIn(text);
  if (used === null) return { ok: false, rule: "numbers" };
  const allowed = allowedNumbers(ctx);
  if (!used.every((n) => allowed.includes(n))) return { ok: false, rule: "numbers" };

  return { ok: true, text };
}

const ReplySchema = z.object({ text: z.string() });

// Takes the text from the first "{" to the last "}", then runs validateLine.
export function parseLineReply(
  content: string,
  ctx: LineContext,
):
  | { ok: true; text: string }
  | { ok: false; reason: "bad_shape" | "rejected" } {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start === -1 || end < start) return { ok: false, reason: "bad_shape" };

  let json: unknown;
  try {
    json = JSON.parse(content.slice(start, end + 1));
  } catch {
    return { ok: false, reason: "bad_shape" };
  }
  const parsed = ReplySchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: "bad_shape" };

  const check = validateLine(parsed.data.text, ctx);
  return check.ok ? { ok: true, text: check.text } : { ok: false, reason: "rejected" };
}
