import { isValidContext } from "@/lib/lines/keys";
import type { LineContext } from "@/lib/lines/keys";
import { LineRequestSchema } from "@/lib/lines/schemas";
import { generateLine } from "@/lib/server/generateLine";

function badRequest(): Response {
  return Response.json({ error: "bad_request" }, { status: 400 });
}

// POST /api/line. Exports only POST, sets no cache headers, reads no cookies.
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest();
  }

  const parsed = LineRequestSchema.safeParse(body);
  if (!parsed.success) return badRequest();

  const { kind, lessonId, mistakeId, a, b } = parsed.data;
  const ctx: LineContext = { kind, problem: { lessonId, a, b }, mistakeId };

  // Rejects a problem outside the lesson's space and a mistake from another lesson.
  if (!isValidContext(ctx)) return badRequest();

  return Response.json(await generateLine(ctx));
}
