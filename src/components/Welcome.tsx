"use client";

import { useCallback, useState } from "react";

import IntroStage from "@/components/IntroStage";
import { GO_LABEL, NEXT_LABEL, WELCOME_BEATS } from "@/lib/intro/copy";

interface Props {
  speak: (text: string) => void;
  onDone: () => void;   // after "Let's go!" or Skip
}

// The welcome (P3): three tap-to-advance beats with Pip waving. Beat 2 shows
// copies of Yes! and Oops! with a highlight ring. They are pictures, not
// buttons, so a tap on them cannot be taken for a verdict.
export default function Welcome({ speak, onDone }: Props) {
  const [beat, setBeat] = useState(0);
  const last = beat === WELCOME_BEATS.length - 1;
  const { line, showVerdictButtons } = WELCOME_BEATS[beat];

  const advance = useCallback(() => {
    if (last) onDone();
    else setBeat((b) => b + 1);
  }, [last, onDone]);

  return (
    <IntroStage
      mood="wave"
      line={line}
      lineId={`welcome:${beat}`}
      advanceLabel={last ? GO_LABEL : NEXT_LABEL}
      onAdvance={advance}
      onSkip={last ? null : onDone}
      speak={speak}
    >
      {showVerdictButtons && (
        // mb-3 keeps the pulsing ring (up to 12 px outside) clear of the step dots.
        <div className="mb-3 flex w-full gap-3" aria-hidden="true">
          <span className="intro-highlight chunky chunky-success flex h-24 min-w-0 flex-1 items-center justify-center gap-2 text-[1.75rem] font-extrabold text-ink">
            <span>👍</span> Yes!
          </span>
          <span className="intro-highlight chunky chunky-oops flex h-24 min-w-0 flex-1 items-center justify-center gap-2 text-[1.75rem] font-extrabold text-ink">
            <span>🙈</span> Oops!
          </span>
        </div>
      )}
      <ol className="m-0 flex list-none gap-2 p-0" aria-label={`Step ${beat + 1} of ${WELCOME_BEATS.length}`}>
        {WELCOME_BEATS.map((_, i) => (
          <li
            key={i}
            aria-hidden="true"
            className={`h-3.5 w-3.5 rounded-full border-2 border-ink ${i <= beat ? "bg-ink" : "bg-transparent"}`}
          />
        ))}
      </ol>
    </IntroStage>
  );
}
