"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import DebugPanel from "@/components/DebugPanel";
import Equation from "@/components/Equation";
import NumberPad from "@/components/NumberPad";
import Pip from "@/components/Pip";
import type { PipMood } from "@/components/Pip";
import ProgressDots from "@/components/ProgressDots";
import SpeechBubble from "@/components/SpeechBubble";
import VerdictButtons from "@/components/VerdictButtons";
import StrategyVisual from "@/components/visuals/StrategyVisual";
import { useEventLog } from "@/hooks/useEventLog";
import { isTutorial, planRound, ROUND_SIZE } from "@/lib/engine/planRound";
import { mistakeWeight } from "@/lib/engine/weights";
import type { PlayFlags } from "@/lib/flags";
import { fallbackLine, STUCK_LINE } from "@/lib/lines/fallbacks";
import { LESSONS } from "@/lib/math/lessons";
import { checkAnswer } from "@/lib/math/problems";
import { createRng } from "@/lib/math/rng";
import type { LessonId, PlannedItem, Problem, Verdict, VisualLevel } from "@/lib/math/types";

interface Props {
  lessonId: LessonId;
  flags: PlayFlags;
}

type Phase = "thinking" | "verdict" | "fix" | "feedback" | "roundEnd";

interface PlayState {
  roundId: string;
  seed: number;
  plan: PlannedItem[];
  index: number;             // 0–9
  phase: Phase;
  verdict: Verdict | null;
  wrongTries: 0 | 1 | 2;
  level: VisualLevel;        // the help ladder; StrategyVisual draws it
  input: string;             // digits typed so far
}

const THINK_MS = 600;
const LAST_INDEX = ROUND_SIZE - 1;

// Fixed lines (02, section 2.4).
const MISS_LINE = "Hmm, let's check together!";
const NOT_YET_LINE = "Not yet. Look at the dots!";
const TOGETHER_LINE = "Let's do it together!";
const FALSE_ALARM_LINE = "Let's check with the dots! I got it right this time!";
const ROUND_END_LINE = "Pip is getting it!";   // mastery comes in H6

interface Say {
  text: string | null;
  mood: PipMood;
}

// What Pip says and how Pip looks (05d, section 5d.4). For now the "oops" line
// is STUCK_LINE or fallbackLine, and the "aha" line is fallbackLine (H8 adds the model).
function say(play: PlayState, item: PlannedItem): Say {
  switch (play.phase) {
    case "thinking":
      return { text: null, mood: "thinking" };
    case "verdict":
      return { text: `I think it's ${item.shownAnswer}!`, mood: "idle" };
    case "fix":
      if (play.wrongTries === 1) return { text: NOT_YET_LINE, mood: "encouraging" };
      if (play.verdict === "yes") return { text: MISS_LINE, mood: "curious" };
      return {
        text:
          item.mistakeId === "stuck" || item.mistakeId === null
            ? STUCK_LINE
            : fallbackLine({ kind: "oops", problem: item.problem, mistakeId: item.mistakeId }),
        mood: "surprised",
      };
    case "feedback":
      if (item.mistakeId === null && play.verdict === "oops") {
        return { text: FALSE_ALARM_LINE, mood: "happy" };
      }
      if (play.wrongTries === 2) return { text: TOGETHER_LINE, mood: "encouraging" };
      return {
        text: fallbackLine({ kind: "aha", problem: item.problem, mistakeId: null }),
        mood: "happy",
      };
    case "roundEnd":
      return { text: ROUND_END_LINE, mood: "happy" };
  }
}

// The 344x160 box. The drawing leaves its bottom-right corner free for 💡
// "Show me", a 64x64 target that is shown in the fix phase while level < 2.
function VisualBox({
  problem,
  level,
  onHelp,
}: {
  problem: Problem;
  level: VisualLevel;
  onHelp: (() => void) | null;
}) {
  return (
    <div className="relative mx-auto h-[160px] w-[344px] max-w-full">
      <StrategyVisual problem={problem} level={level} />
      {onHelp && (
        <button
          type="button"
          aria-label="Show me"
          onClick={onHelp}
          className="absolute bottom-0 right-0 flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-[var(--ink)] bg-[var(--highlight)] text-[32px]"
        >
          <span aria-hidden="true">💡</span>
        </button>
      )}
    </div>
  );
}

const BIG_BUTTON =
  "flex h-24 w-full items-center justify-center gap-2 rounded-2xl text-[28px] font-bold text-white";

export default function PlayScreen({ lessonId, flags }: Props) {
  const { ready, events, append } = useEventLog();
  const [play, setPlay] = useState<PlayState | null>(null);
  const started = useRef(false);        // guards the starting effect (dev runs effects twice)
  const roundsStarted = useRef(0);      // rounds started on this page visit
  const shownAt = useRef(0);            // when the current item appeared

  // The seed is ?seed= plus the rounds started on this visit. With no ?seed=, it
  // comes from the clock (05b, section 5b.3). All of this runs in effects and
  // event handlers, never during render, so the server and the browser agree.
  const startRound = useCallback(() => {
    const t = Date.now();
    const roundId = `r${t}`;
    const seed = (flags.seed ?? t % 1_000_000) + roundsStarted.current;
    roundsStarted.current += 1;
    const plan = planRound(lessonId, events, createRng(seed));
    append({ type: "round_started", roundId, lessonId, seed, tutorial: isTutorial(events) });
    setPlay({
      roundId,
      seed,
      plan,
      index: 0,
      phase: "thinking",
      verdict: null,
      wrongTries: 0,
      level: 0,
      input: "",
    });
  }, [lessonId, flags.seed, events, append]);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    startRound();
  }, [ready, startRound]);

  // thinking → verdict after 600 ms. The timer is cleared if the screen unmounts.
  useEffect(() => {
    if (!play || play.phase !== "thinking") return;
    const item = play.plan[play.index];
    const timer = window.setTimeout(() => {
      shownAt.current = Date.now();
      append({
        type: "item_shown",
        roundId: play.roundId,
        index: play.index,
        problem: item.problem,
        mistakeId: item.mistakeId,
        shownAnswer: item.shownAnswer,
      });
      setPlay({ ...play, phase: "verdict" });
    }, THINK_MS);
    return () => window.clearTimeout(timer);
  }, [play, append]);

  // item_done, and round_done straight after it for the last item.
  function finishItem(state: PlayState) {
    append({ type: "item_done", roundId: state.roundId, index: state.index });
    if (state.index === LAST_INDEX) append({ type: "round_done", roundId: state.roundId });
  }

  function onVerdict(verdict: Verdict) {
    if (!play || play.phase !== "verdict") return;
    const item = play.plan[play.index];
    append({
      type: "verdict",
      roundId: play.roundId,
      index: play.index,
      verdict,
      ms: Math.max(0, Date.now() - shownAt.current),
    });
    if (item.mistakeId === null) {
      // Accept, or a false alarm: straight to feedback.
      finishItem(play);
      setPlay({ ...play, phase: "feedback", verdict, level: 2 });
    } else {
      // A catch opens the visual at level 0, a miss at level 1.
      setPlay({ ...play, phase: "fix", verdict, level: verdict === "oops" ? 0 : 1 });
    }
  }

  function onSubmit() {
    if (!play || play.phase !== "fix" || play.input === "") return;
    const item = play.plan[play.index];
    const value = Number(play.input);
    append({ type: "fix_try", roundId: play.roundId, index: play.index, value });

    if (checkAnswer(item.problem, value)) {
      finishItem(play);
      setPlay({ ...play, phase: "feedback", level: 2, input: "" });
    } else if (play.wrongTries === 0) {
      setPlay({
        ...play,
        wrongTries: 1,
        level: Math.min(2, play.level + 1) as VisualLevel,
        input: "",
      });
    } else {
      finishItem(play);
      setPlay({ ...play, phase: "feedback", wrongTries: 2, level: 2, input: "" });
    }
  }

  // 💡 raises the level by one. It is not a try and it does not change credit.
  function onHelp() {
    if (!play || play.phase !== "fix" || play.level >= 2) return;
    const level = (play.level + 1) as 1 | 2;
    append({ type: "help_used", roundId: play.roundId, index: play.index, level });
    setPlay({ ...play, level });
  }

  function onNext() {
    if (!play || play.phase !== "feedback") return;
    if (play.index < LAST_INDEX) {
      setPlay({
        ...play,
        index: play.index + 1,
        phase: "thinking",
        verdict: null,
        wrongTries: 0,
        level: 0,
        input: "",
      });
    } else {
      setPlay({ ...play, phase: "roundEnd" });
    }
  }

  const weights: Record<string, number> = {};
  for (const id of LESSONS[lessonId].mistakeIds) weights[id] = mistakeWeight(id, events);

  if (!play) {
    // The log is not ready yet: Pip alone, no items.
    return (
      <main className="flex flex-1 items-center justify-center p-2">
        <Pip mood="wave" size={96} />
      </main>
    );
  }

  const item = play.plan[play.index];
  const { text, mood } = say(play, item);

  return (
    <main className="flex flex-1 flex-col gap-2 p-2">
      <header className="flex h-16 items-center justify-between">
        <Link
          href="/"
          aria-label="Home"
          className="flex h-16 w-16 items-center justify-center rounded-2xl text-[32px]"
        >
          <span aria-hidden="true">🏠</span>
        </Link>
        <ProgressDots
          total={ROUND_SIZE}
          current={play.phase === "roundEnd" ? ROUND_SIZE : play.index}
        />
        <div className="w-16" aria-hidden="true" />
      </header>

      {play.phase === "roundEnd" ? (
        <section className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Pip mood={mood} size={120} />
          <h1 className="text-[28px] font-bold leading-tight">{text}</h1>
          <button type="button" onClick={startRound} className={`${BIG_BUTTON} bg-[var(--next)]`}>
            Play again ➜
          </button>
          <Link
            href="/"
            className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl border-4 border-[var(--ink)] bg-white text-[28px] font-bold"
          >
            <span aria-hidden="true">🏠</span> Pick a trick
          </Link>
        </section>
      ) : (
        <>
          <div className="flex min-h-[72px] items-center gap-2">
            <Pip mood={mood} />
            <SpeechBubble text={text} />
          </div>
          {play.phase === "fix" ? (
            <Equation
              problem={item.problem}
              right={play.input}
              variant="input"
              shake={play.wrongTries}
            />
          ) : play.phase === "feedback" ? (
            <Equation
              problem={item.problem}
              right={String(item.correctAnswer)}
              variant="correct"
            />
          ) : (
            <Equation
              problem={item.problem}
              right={play.phase === "verdict" ? String(item.shownAnswer) : ""}
              variant="pip"
            />
          )}
          <VisualBox
            problem={item.problem}
            level={play.level}
            onHelp={play.phase === "fix" && play.level < 2 ? onHelp : null}
          />
          {(play.phase === "thinking" || play.phase === "verdict") && (
            <>
              <p className="m-0 text-center text-[22px] font-bold leading-tight">Is Pip right?</p>
              <VerdictButtons disabled={play.phase !== "verdict"} onVerdict={onVerdict} />
            </>
          )}
          {play.phase === "fix" && (
            <NumberPad
              value={play.input}
              onChange={(input) => setPlay({ ...play, input })}
              onSubmit={onSubmit}
            />
          )}
          {play.phase === "feedback" && (
            <button type="button" onClick={onNext} className={`${BIG_BUTTON} bg-[var(--next)]`}>
              Next ➜
            </button>
          )}
        </>
      )}

      {flags.debug && (
        <DebugPanel
          seed={play.seed}
          plan={play.plan}
          index={play.index}
          weights={weights}
          lineSource={null}
        />
      )}
    </main>
  );
}
