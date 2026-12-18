import "server-only";

import { APIConnectionTimeoutError } from "openai";
import type { ChatCompletionCreateParamsNonStreaming } from "openai/resources/chat/completions";

import { fallbackLine } from "@/lib/lines/fallbacks";
import { lineKey } from "@/lib/lines/keys";
import type { LineContext } from "@/lib/lines/keys";
import { buildLineRequest } from "@/lib/lines/prompts";
import type { LineResponse } from "@/lib/lines/schemas";
import { parseLineReply } from "@/lib/lines/validate";
import { getLlm, takeBudget } from "@/lib/server/openrouter";

type Reason = NonNullable<LineResponse["reason"]>;

// Asks the model for one line, validates it, and falls back to the fixed line
// on any problem. It never throws. The model never decides correctness (D1).
export async function generateLine(ctx: LineContext): Promise<LineResponse> {
  const started = Date.now();

  function fallback(reason: Reason): LineResponse {
    console.warn("[line]", reason, lineKey(ctx));
    return {
      text: fallbackLine(ctx),
      source: "fallback",
      reason,
      ms: Date.now() - started,
    };
  }

  const llm = getLlm();
  if (llm === null) return fallback("no_key");
  if (!takeBudget()) return fallback("budget");

  let content: string;
  try {
    // reasoning and provider are OpenRouter fields the SDK's types do not know.
    // The SDK sends unknown fields unchanged.
    const body = buildLineRequest(ctx, llm.model) as unknown as ChatCompletionCreateParamsNonStreaming;
    const completion = await llm.client.chat.completions.create(body);
    content = completion.choices[0]?.message?.content ?? "";
  } catch (error) {
    return fallback(error instanceof APIConnectionTimeoutError ? "timeout" : "upstream_error");
  }

  const parsed = parseLineReply(content, ctx);
  if (!parsed.ok) return fallback(parsed.reason);

  return { text: parsed.text, source: "llm", ms: Date.now() - started };
}
