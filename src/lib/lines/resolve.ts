import pack from "@/data/lines.json";
import type { ResolveFlags } from "@/lib/flags";
import { fallbackLine } from "@/lib/lines/fallbacks";
import { lineKey } from "@/lib/lines/keys";
import type { LineContext } from "@/lib/lines/keys";
import { PROMPT_VERSION } from "@/lib/lines/prompts";
import { LineResponseSchema } from "@/lib/lines/schemas";
import { validateLine } from "@/lib/lines/validate";
import { readCachedLine, writeCachedLine } from "@/lib/storage/storage";

export type LineSource = "fixed" | "pack" | "cache" | "llm" | "fallback";
export interface LineResult {
  text: string;
  source: LineSource;
}

const REQUEST_TIMEOUT_MS = 3500;

// A pack written under another promptVersion is treated as empty.
const PACK_LINES: Readonly<Record<string, string>> =
  pack.promptVersion === PROMPT_VERSION ? (pack.lines as Record<string, string>) : {};

// Synchronous. Checks the pack (unless flags.pack is false), then the cache.
export function lookupLine(ctx: LineContext, flags: ResolveFlags): LineResult | null {
  const key = lineKey(ctx);
  if (flags.pack) {
    const text = PACK_LINES[key];
    if (text !== undefined) return { text, source: "pack" };
  }
  const cached = readCachedLine(key);
  if (cached !== null) return { text: cached, source: "cache" };
  return null;
}

function fallbackResult(ctx: LineContext): LineResult {
  return { text: fallbackLine(ctx), source: "fallback" };
}

// Asks /api/line. Only kind, lessonId, mistakeId, a and b are sent (D9).
// Returns null for anything but a 200 with a valid body. May throw: the caller catches.
async function requestLine(ctx: LineContext, signal: AbortSignal): Promise<LineResult | null> {
  const response = await fetch("/api/line", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: ctx.kind,
      lessonId: ctx.problem.lessonId,
      mistakeId: ctx.mistakeId,
      a: ctx.problem.a,
      b: ctx.problem.b,
    }),
    signal,
  });
  if (response.status !== 200) return null;

  const parsed = LineResponseSchema.safeParse(await response.json());
  if (!parsed.success || parsed.data.source !== "llm") return null;

  // D4: the text is checked again in the browser before it can reach the screen.
  const check = validateLine(parsed.data.text, ctx);
  return check.ok ? { text: check.text, source: "llm" } : null;
}

// Pack, then cache, then the model, then the fixed line. Never throws.
export async function resolveLine(
  ctx: LineContext,
  flags: ResolveFlags,
  signal: AbortSignal,
): Promise<LineResult> {
  const found = lookupLine(ctx, flags);
  if (found !== null) return found;
  if (!flags.llm) return fallbackResult(ctx);

  // The request is raced against a 3500 ms timer, and is cancelled if the
  // timer wins or the caller aborts.
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal.aborted) return fallbackResult(ctx);
  signal.addEventListener("abort", onAbort);
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => {
        controller.abort();
        resolve(null);
      }, REQUEST_TIMEOUT_MS);
    });
    const result = await Promise.race([requestLine(ctx, controller.signal), timeout]);
    if (result === null) return fallbackResult(ctx);
    writeCachedLine(lineKey(ctx), result.text);
    return result;
  } catch {
    return fallbackResult(ctx);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}
