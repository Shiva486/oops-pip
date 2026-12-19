"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import DebugPanel from "@/components/DebugPanel";
import Equation from "@/components/Equation";
import NumberPad from "@/components/NumberPad";
import Pip from "@/components/Pip";
import PlayPlaceholder, { PLAY_MAIN_CLASS } from "@/components/PipPlaceholder";
import type { PipMood } from "@/components/Pip";
import ProgressDots from "@/components/ProgressDots";
import RoundEnd from "@/components/RoundEnd";
import SpeechBubble from "@/components/SpeechBubble";
import TrickWarmup from "@/components/TrickWarmup";
import VerdictButtons from "@/components/VerdictButtons";
import Welcome from "@/components/Welcome";
import StrategyVisual from "@/components/visuals/StrategyVisual";
import { useEventLog } from "@/hooks/useEventLog";
import { useLine } from "@/hooks/useLine";
import { useSpeech } from "@/hooks/useSpeech";
import { deriveItems } from "@/lib/engine/derive";
import { summarizeRound } from "@/lib/engine/mastery";
import { isTutorial, planRound, ROUND_SIZE } from "@/lib/engine/planRound";
import { mistakeWeight } from "@/lib/engine/weights";
import type { PlayFlags } from "@/lib/flags";
import { needsTrick } from "@/lib/intro/seen";
import { STUCK_LINE } from "@/lib/lines/fallbacks";
import {
  FALSE_ALARM_LINE,
  MISS_LINE,
  NOT_YET_LINE,
  TOGETHER_LINE,
  answerLine,
  withReaction,
} from "@/lib/lines/fixed";
import type { LineContext } from "@/lib/lines/keys";
import type { LineSource } from "@/lib/lines/resolve";
import { LESSONS } from "@/lib/math/lessons";
import { checkAnswer } from "@/lib/math/problems";
import { createRng } from "@/lib/math/rng";
import type { LessonId, PlannedItem, Problem, Verdict, VisualLevel } from "@/lib/math/types";

interface Props {
  lessonId: LessonId;
  flags: PlayFlags;
  intro?: boolean;   // ?intro=1: show the welcome and the trick warm-up (P3)
}

// Before the round (P3): the welcome only when forced by ?intro=1 (Home shows
// it on a first visit), then "Pip's trick" the first time a lesson is played.
type IntroStageName = "welcome" | "trick" | "play";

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

// The fixed lines live in src/lib/lines/fixed.ts (they replace 02, section 2.4).

interface Say {
  text: string | null;
  mood: PipMood;
  source: LineSource | null;   // where the text on screen came from; null while the dots show
}

// A line from useLine: text is null (and source null) until it is ready.
interface Resolved {
  text: string | null;
  source: LineSource | null;
}

// A line from the reviewed pack gets a reaction word in front ("Aha! ",
// "Oops! ") when it has none (fixed.ts). Lines from the cache, the model or the
// fallbacks are shown as they come.
function warmed(line: Resolved, ctx: LineContext): string | null {
  if (line.text === null || line.source !== "pack") return line.text;
  return withReaction(line.text, ctx);
}

// What Pip says and how Pip looks (05d, section 5d.4). The "oops" line and the
// "aha" line come from useLine; every other line is fixed text.
function say(play: PlayState, item: PlannedItem, oops: Resolved, aha: Resolved): Say {
  switch (play.phase) {
    case "thinking":
      return { text: null, mood: "thinking", source: null };
    case "verdict":
      // The wording depends on the item's position only, never on whether Pip is right.
      return { text: answerLine(play.index, item.shownAnswer), mood: "idle", source: "fixed" };
    case "fix":
      if (play.wrongTries === 1) {
        return { text: NOT_YET_LINE, mood: "encouraging", source: "fixed" };
      }
      if (play.verdict === "yes") return { text: MISS_LINE, mood: "curious", source: "fixed" };
      if (item.mistakeId === "stuck" || item.mistakeId === null) {
        return { text: STUCK_LINE, mood: "surprised", source: "fixed" };
      }
      return {
        text: warmed(oops, { kind: "oops", problem: item.problem, mistakeId: item.mistakeId }),
        mood: "surprised",
        source: oops.source,
      };
    case "feedback":
      if (item.mistakeId === null && play.verdict === "oops") {
        return { text: FALSE_ALARM_LINE, mood: "happy", source: "fixed" };
      }
      if (play.wrongTries === 2) {
        return { text: TOGETHER_LINE, mood: "encouraging", source: "fixed" };
      }
      return {
        text: warmed(aha, { kind: "aha", problem: item.problem, mistakeId: null }),
        mood: "happy",
        source: aha.source,
      };
    case "roundEnd":
      // RoundEnd draws its own title and mood (it knows if the lesson is mastered).
      return { text: null, mood: "happy", source: null };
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
    <div className="relative mx-auto h-[10rem] w-[21.5rem] max-w-full">
      <StrategyVisual problem={problem} level={level} />
      {onHelp && (
        <button
          type="button"
          aria-label="Show me"
          onClick={onHelp}
          className="chunky chunky-sun absolute bottom-1 right-0 flex h-16 w-16 items-center justify-center text-[2rem]"
        >
          <span aria-hidden="true">💡</span>
        </button>
      )}
    </div>
  );
}

const BIG_BUTTON =
  "chunky flex h-24 w-full items-center justify-center gap-2 text-[1.75rem] font-extrabold text-ink";

// Phones fill the screen from the top. From 768 px the play area is centred
// vertically (PlayScreen only; Home and Grown-ups still start at the top).
// Shared with the loading placeholder, so both lay out the same way.
const MAIN = PLAY_MAIN_CLASS;

export default function PlayScreen({ lessonId, flags, intro = false }: Props) {
  const { ready, events, settings, append } = useEventLog();
  const { supported, speak, cancel, speaking, word } = useSpeech(settings.readAloud);
  const [play, setPlay] = useState<PlayState | null>(null);
  const [welcomeDone, setWelcomeDone] = useState(false);
  const [trickDone, setTrickDone] = useState(false);
  // Worked out from the log, so nothing new is stored (D6). No event is
  // appended before the round starts, so this cannot change mid-intro.
  const introStage: IntroStageName =
    intro && !welcomeDone
      ? "welcome"
      : !trickDone && (intro || needsTrick(lessonId, events))
        ? "trick"
        : "play";
  const started = useRef(false);        // guards the starting effect (dev runs effects twice)
  const roundsStarted = useRef(0);      // rounds started on this page visit
  const shownAt = useRef(0);            // when the current item appeared
  const nextRef = useRef<HTMLButtonElement>(null);   // P6: focus moves here in feedback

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
    if (!ready || started.current || introStage !== "play") return;
    started.current = true;
    startRound();
  }, [ready, introStage, startRound]);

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

  // Both lines are requested as soon as the item starts, so they are usually
  // ready before the child taps. A null ctx means: not ready yet, Pip is right,
  // or the mistake is "stuck" (that one has a fixed line).
  const current = play ? play.plan[play.index] : null;
  const oopsCtx: LineContext | null =
    current !== null && current.mistakeId !== null && current.mistakeId !== "stuck"
      ? { kind: "oops", problem: current.problem, mistakeId: current.mistakeId }
      : null;
  const ahaCtx: LineContext | null =
    current !== null ? { kind: "aha", problem: current.problem, mistakeId: null } : null;
  const oopsLine = useLine(oopsCtx, flags);
  const ahaLine = useLine(ahaCtx, flags);

  const said = play ? say(play, play.plan[play.index], oopsLine, ahaLine) : null;
  const spokenText = said ? said.text : null;
  // Names the line on screen. The same words can come up on two items or two
  // phases, and each of those is a new line that is spoken again.
  const lineId = play ? `${play.roundId}:${play.index}:${play.phase}:${play.wrongTries}` : null;

  // Speak each new line. While the bubble shows dots (or the item changes, or the
  // round ends) the text is null, which stops any speech still playing. A late
  // model line is spoken when it appears, because its text changes from null.
  useEffect(() => {
    if (spokenText === null) {
      cancel();
      return;
    }
    speak(spokenText);
  }, [lineId, spokenText, speak, cancel]);

  // P6: when feedback appears, focus moves to Next, so Enter or Space goes on
  // to the next item. preventScroll: the screen never scrolls.
  const feedbackId = play && play.phase === "feedback" ? `${play.roundId}:${play.index}` : null;
  useEffect(() => {
    if (feedbackId !== null) nextRef.current?.focus({ preventScroll: true });
  }, [feedbackId]);

  if (ready && introStage !== "play") {
    return (
      <main className={MAIN}>
        <header className="flex h-16 items-center">
          <Link
            href="/"
            aria-label="Home"
            className="flex h-16 w-16 items-center justify-center rounded-3xl text-[2rem]"
          >
            <span aria-hidden="true">🏠</span>
          </Link>
        </header>
        {introStage === "welcome" ? (
          <Welcome speak={speak} onDone={() => setWelcomeDone(true)} />
        ) : (
          <TrickWarmup lessonId={lessonId} speak={speak} onDone={() => setTrickDone(true)} />
        )}
      </main>
    );
  }

  if (!play || !said) {
    // The log is not ready yet (P6): a still Pip where the real one will be.
    return <PlayPlaceholder />;
  }

  const item = play.plan[play.index];
  const { text, mood, source } = said;

  return (
    <main className={MAIN}>
      <header className="flex h-16 items-center justify-between">
        <Link
          href="/"
          aria-label="Home"
          className="flex h-16 w-16 items-center justify-center rounded-3xl text-[2rem]"
        >
          <span aria-hidden="true">🏠</span>
        </Link>
        <ProgressDots
          total={ROUND_SIZE}
          current={play.phase === "roundEnd" ? ROUND_SIZE : play.index}
        />
        {supported ? (
          <button
            type="button"
            aria-label="Read aloud"
            onClick={() => {
              if (text !== null) speak(text);
            }}
            className="flex h-16 w-16 items-center justify-center rounded-3xl text-[2rem]"
          >
            <span aria-hidden="true">🔊</span>
          </button>
        ) : (
          <div className="w-16" aria-hidden="true" />
        )}
      </header>

      {play.phase === "roundEnd" ? (
        <RoundEnd
          lesson={LESSONS[lessonId]}
          summary={summarizeRound(
            lessonId,
            deriveItems(events).filter((r) => r.roundId === play.roundId),
          )}
          onPlayAgain={startRound}
        />
      ) : (
        // P6: a new item fades in over 150 ms (opacity only, so nothing moves;
        // off under reduced motion). The key is the item, not the phase.
        <div key={`${play.roundId}:${play.index}`} className="item-fade flex flex-col gap-2">
          <div className="flex min-h-[72px] items-center gap-2">
            {/* P4 props only. Gaze: up while thinking, at the child for the verdict,
                down at the answer while it is fixed. The sparkle marks an aha after
                a fix; each digit typed is one nod. */}
            <Pip
              mood={mood}
              speaking={speaking}
              word={word}
              look={play.phase === "thinking" ? "up" : play.phase === "fix" ? "down" : "child"}
              sparkle={play.phase === "feedback" && item.mistakeId !== null && play.wrongTries < 2}
              listen={play.phase === "fix" ? play.input.length : 0}
            />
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
              <p className="m-0 text-center text-[1.375rem] font-extrabold leading-tight">Is Pip right?</p>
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
            <button
              ref={nextRef}
              type="button"
              onClick={onNext}
              className={`${BIG_BUTTON} chunky-primary`}
            >
              Next ➜
            </button>
          )}
        </div>
      )}

      {flags.debug && (
        <DebugPanel
          seed={play.seed}
          plan={play.plan}
          index={play.index}
          weights={weights}
          lineSource={source}
        />
      )}
    </main>
  );
}
