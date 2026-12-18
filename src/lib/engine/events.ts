import { z } from "zod";

import { LESSON_IDS, LESSON_MISTAKE_IDS } from "@/lib/math/types";

export const LessonIdSchema = z.enum(LESSON_IDS);

export const LessonMistakeIdSchema = z.enum(LESSON_MISTAKE_IDS);
export const MistakeIdSchema = z.enum([...LESSON_MISTAKE_IDS, "stuck"]);
// All three derive from the lists in types.ts, so an id is added in one place.

const ProblemSchema = z.object({
  lessonId: LessonIdSchema,
  a: z.number().int().min(1).max(18),
  b: z.number().int().min(1).max(9),
});
const Base = { t: z.number().int().nonnegative(), roundId: z.string().min(1) };
const Item = { ...Base, index: z.number().int().min(0).max(9) };

export const GameEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("round_started"), ...Base,
             lessonId: LessonIdSchema,
             seed: z.number().int(), tutorial: z.boolean() }),
  z.object({ type: z.literal("item_shown"), ...Item,
             problem: ProblemSchema,
             mistakeId: MistakeIdSchema.nullable(),
             shownAnswer: z.number().int().min(0).max(199) }),
  z.object({ type: z.literal("verdict"), ...Item,
             verdict: z.enum(["yes", "oops"]),
             ms: z.number().int().nonnegative() }),   // from item_shown to the tap
  z.object({ type: z.literal("help_used"), ...Item,
             level: z.union([z.literal(1), z.literal(2)]) }),
  z.object({ type: z.literal("fix_try"), ...Item,
             value: z.number().int().min(0).max(99) }),
  z.object({ type: z.literal("item_done"), ...Item }),
  z.object({ type: z.literal("round_done"), ...Base }),
]);
export type GameEvent = z.infer<typeof GameEventSchema>;

type DistributiveOmit<T, K extends PropertyKey> =
  T extends unknown ? Omit<T, K> : never;
export type NewEvent = DistributiveOmit<GameEvent, "t">;  // the hook adds t
