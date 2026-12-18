import { z } from "zod";

import { LessonIdSchema, LessonMistakeIdSchema } from "@/lib/engine/events";

// The body of POST /api/line. Nothing typed or chosen by the child is in it
// (D9): only the lesson id, the mistake id and the operands. "stuck" is
// rejected because it is not a LessonMistakeId.
export const LineRequestSchema = z.object({
  kind: z.enum(["oops", "aha"]),
  lessonId: LessonIdSchema,
  mistakeId: LessonMistakeIdSchema.nullable(),
  a: z.number().int().min(1).max(18),
  b: z.number().int().min(1).max(9),
});
export type LineRequest = z.infer<typeof LineRequestSchema>;

export const LineResponseSchema = z.object({
  text: z.string().min(1).max(80),
  source: z.enum(["llm", "fallback"]),
  reason: z
    .enum(["no_key", "timeout", "upstream_error", "bad_shape", "rejected", "budget"])
    .optional(),
  ms: z.number().int().nonnegative(),
});
export type LineResponse = z.infer<typeof LineResponseSchema>;
