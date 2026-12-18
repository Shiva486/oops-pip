import type { LineContext } from "@/lib/lines/keys";
import { allowedNumbers } from "@/lib/lines/validate";
import { LESSONS } from "@/lib/math/lessons";
import { applyMistake, mistakeDetail } from "@/lib/math/mistakes";
import { correctAnswer } from "@/lib/math/problems";
import { strategyDetail } from "@/lib/math/strategy";

export const PROMPT_VERSION = 1; // raise it whenever a prompt changes

// The prompts are copied from 05c, sections 5c.2 and 5c.6. Do not reword them:
// the pass rates in 05c were measured with this wording.
export const LINE_SYSTEM_PROMPT = [
  "You write one short line for Pip, a small friendly robot who is learning math.",
  "Pip is talking to a 6-year-old child who is helping Pip.",
  "",
  "Rules:",
  "- One or two very short sentences. At most 10 words in total.",
  "- Use easy words a 6-year-old knows.",
  '- Pip says "I". Pip is cheerful, never sad or scared.',
  "- Never say the child made a mistake. Never use these words: wrong, bad, fail, dumb, stupid.",
  "- Use only the numbers you are told you may use. Write numbers as digits.",
  "- No emoji, no quote marks, no names, no questions.",
  '- Reply with JSON only: {"text": "..."}',
].join("\n");

export function buildLineUserPrompt(ctx: LineContext): string {
  const { kind, problem, mistakeId } = ctx;
  const lesson = LESSONS[problem.lessonId];
  const allowed = allowedNumbers(ctx).join(", ");
  const head = `Lesson: ${lesson.name}. Problem: ${problem.a} ${lesson.op} ${problem.b}.`;

  if (kind === "oops") {
    if (mistakeId === null) throw new Error("buildLineUserPrompt: an oops line needs a mistake");
    return [
      head,
      `Pip answered ${applyMistake(mistakeId, problem)}. That is a mistake.`,
      `What Pip did: ${mistakeDetail(mistakeId, problem)}.`,
      'Write what Pip says when Pip sees the mistake. Start with "Oops!".',
      "Say only what Pip did. Do not say the right answer. Do not say how to fix it.",
      `You may use only these numbers: ${allowed}.`,
    ].join("\n");
  }

  return [
    `${head} The right answer is ${correctAnswer(problem)}.`,
    `The trick: ${lesson.strategy}.`,
    `Steps for this problem: ${strategyDetail(problem)}.`,
    'Write what Pip says to show the trick for this problem. Do not start with "Oops".',
    `You may use only these numbers: ${allowed}.`,
  ].join("\n");
}

export interface LineRequestBody {
  model: string;
  messages: { role: "system" | "user"; content: string }[];
  response_format: {
    type: "json_schema";
    json_schema: {
      name: string;
      strict: boolean;
      schema: {
        type: "object";
        properties: { text: { type: "string" } };
        required: string[];
        additionalProperties: boolean;
      };
    };
  };
  max_tokens: number;
  reasoning: { effort: "none" };
  provider: { require_parameters: boolean; data_collection: "deny" };
}

// The exact body sent to OpenRouter. Do not add `temperature`: the backup
// model does not list it, and require_parameters would then find no endpoint.
export function buildLineRequest(ctx: LineContext, model: string): LineRequestBody {
  return {
    model,
    messages: [
      { role: "system", content: LINE_SYSTEM_PROMPT },
      { role: "user", content: buildLineUserPrompt(ctx) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "pip_line",
        strict: true,
        schema: {
          type: "object",
          properties: { text: { type: "string" } },
          required: ["text"],
          additionalProperties: false,
        },
      },
    },
    max_tokens: 60,
    reasoning: { effort: "none" },
    provider: { require_parameters: true, data_collection: "deny" },
  };
}
