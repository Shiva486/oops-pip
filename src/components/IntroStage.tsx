"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

import Pip from "@/components/Pip";
import type { PipMood } from "@/components/Pip";
import SpeechBubble from "@/components/SpeechBubble";
import { SKIP_LABEL } from "@/lib/intro/copy";

// The frame shared by the welcome and the trick warm-up (P3): Pip and the
// bubble at the top, the beat's content, one big advance button, and Skip.
// Each new line is spoken. Enter and Space advance, except on a focused link
// or button (that key belongs to the control, as in NumberPad).

const BUTTON =
  "chunky flex w-full items-center justify-center gap-2 text-[1.75rem] font-extrabold text-ink";

function isControl(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest("a, button") !== null;
}

interface Props {
  mood: PipMood;
  line: string;
  lineId: string;            // a new id means a new line, spoken once
  advanceLabel: string;
  onAdvance: () => void;
  onSkip: (() => void) | null;
  speak: (text: string) => void;
  children?: ReactNode;
}

export default function IntroStage({
  mood,
  line,
  lineId,
  advanceLabel,
  onAdvance,
  onSkip,
  speak,
  children,
}: Props) {
  // Speak each new line. lineId changes per beat, so the same words on two
  // beats are spoken again.
  useEffect(() => {
    speak(line);
  }, [lineId, line, speak]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      if (isControl(event.target)) return;
      event.preventDefault();   // Space would otherwise scroll
      onAdvance();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onAdvance]);

  return (
    <section className="flex flex-1 flex-col gap-3" aria-roledescription="introduction">
      <div className="flex min-h-[4.5rem] items-center gap-2">
        <Pip mood={mood} />
        <SpeechBubble text={line} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3">{children}</div>
      <button type="button" onClick={onAdvance} className={`${BUTTON} chunky-primary h-24`}>
        {advanceLabel} <span aria-hidden="true">➜</span>
      </button>
      {onSkip ? (
        <button
          type="button"
          onClick={onSkip}
          className="flex h-16 items-center justify-center self-center px-6 text-[1.25rem] font-bold underline"
        >
          {SKIP_LABEL}
        </button>
      ) : (
        <div className="h-16" aria-hidden="true" />
      )}
    </section>
  );
}
