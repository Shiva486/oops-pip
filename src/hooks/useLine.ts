import { useEffect, useMemo, useState } from "react";

import type { ResolveFlags } from "@/lib/flags";
import { lineKey } from "@/lib/lines/keys";
import type { LineContext } from "@/lib/lines/keys";
import { lookupLine, resolveLine } from "@/lib/lines/resolve";
import type { LineResult, LineSource } from "@/lib/lines/resolve";

interface Resolved {
  key: string;
  result: LineResult;
}

// A line for one context. A null ctx gives nothing. The pack and the cache are
// checked first and a hit is returned at once, with no request. On a miss the
// text is null (the bubble shows dots) while resolveLine runs, and the request
// is aborted when the context changes or the screen unmounts, so a line for an
// earlier item is never shown.
export function useLine(
  ctx: LineContext | null,
  flags: ResolveFlags,
): { text: string | null; source: LineSource | null } {
  const key = ctx === null ? null : lineKey(ctx);
  const { llm, pack } = flags;
  const [resolved, setResolved] = useState<Resolved | null>(null);

  // ctx is a new object on every render, so the effects below depend on its key.
  // lookupLine reads localStorage, which is safe here: PlayScreen passes a null
  // ctx until the event log is ready, so the server render never gets this far.
  const hit = useMemo(
    () => (ctx === null ? null : lookupLine(ctx, { llm, pack })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, llm, pack],
  );

  useEffect(() => {
    if (ctx === null || key === null || hit !== null) return;
    const controller = new AbortController();
    resolveLine(ctx, { llm, pack }, controller.signal).then((result) => {
      if (!controller.signal.aborted) setResolved({ key, result });
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hit, llm, pack]);

  if (key === null) return { text: null, source: null };
  if (hit !== null) return { text: hit.text, source: hit.source };
  if (resolved !== null && resolved.key === key) {
    return { text: resolved.result.text, source: resolved.result.source };
  }
  return { text: null, source: null };
}
