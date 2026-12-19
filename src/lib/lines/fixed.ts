// Pip's fixed lines on the Play screen (they replace 02, section 2.4's table),
// and the reaction-word wrapper for lines from the reviewed pack.
// Every line keeps 02's copy rules: at most 12 words and 80 characters, and no
// banned word (fixed.test.ts checks them). No LLM text is written here.
import type { LineContext, LineKind } from "@/lib/lines/keys";
import { validateLine } from "@/lib/lines/validate";

// Pip's answer, one wording per item. Pip always commits to an answer, and
// the wording is chosen by the item's position only, never by whether Pip is
// right, so a child cannot learn to read the wording as a hint. The number is
// always `shownAnswer` from the math code (D1).
const ANSWER_LINES: readonly ((n: number) => string)[] = [
  (n) => `Hmm... I think it's ${n}!`,
  // Fits both lessons: "counted it up" sounded wrong for Take away.
  (n) => `I worked it out. I got ${n}!`,
  (n) => `Ooh, I know this! It's ${n}.`,
  (n) => `Hmm... my answer is ${n}!`,
];

export const ANSWER_VARIANTS = ANSWER_LINES.length;

// `index` is the item's position in the round (0–9). It takes nothing else.
export function answerLine(index: number, shownAnswer: number): string {
  return ANSWER_LINES[index % ANSWER_LINES.length](shownAnswer);
}

// The child said Yes, but Pip was wrong.
export const MISS_LINE = "Hmm, wait a second. Let's check with the dots!";
// A wrong fix, first try. Not "So close!": the child's answer may not be close.
export const NOT_YET_LINE = "Good try! Let's look at the dots again.";
// A wrong fix, second try: the answer is filled in and shown together.
export const TOGETHER_LINE = "That's a tricky one. Let's do it together!";
// The child said Oops, but Pip was right.
export const FALSE_ALARM_LINE = "Let's check the dots... Phew, I got this one right!";

// Reaction words a line may already start with. A pack line that starts with
// one of these is shown as it is.
const REACTION_START = /^(oops|whoops|uh-oh|aha|ah|oh|ooh|hmm|wow|yay|phew|i see)\b/i;

const REACTION_PREFIX: Record<LineKind, string> = {
  aha: "Aha! ",
  oops: "Oops! ",
};

export function startsWithReaction(text: string): boolean {
  return REACTION_START.test(text.trim());
}

// A pack line with a reaction word in front: "Aha! " for an aha line, "Oops! "
// for an oops line. Added only when the line does not start with a reaction
// word already, and only when the longer line still passes every validator
// (12 words, 80 characters, characters, banned words, numbers). Otherwise the
// reviewed line is shown unchanged. The prefix is fixed text, so D4 holds: the
// model's words are not changed and the result is validated again.
export function withReaction(text: string, ctx: LineContext): string {
  if (startsWithReaction(text)) return text;
  const wrapped = REACTION_PREFIX[ctx.kind] + text;
  return validateLine(wrapped, ctx).ok ? wrapped : text;
}
