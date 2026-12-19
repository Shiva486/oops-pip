"use client";

import Link from "next/link";
import { useEffect } from "react";

import Pip from "@/components/Pip";
import SpeechBubble from "@/components/SpeechBubble";

// The friendly error screen (P6), shared by app/error.tsx and
// play/[lessonId]/error.tsx. Nothing about the error is shown to the child.
// "Try again" re-renders the segment; Home is always there too.

const BUTTON =
  "chunky flex w-full items-center justify-center gap-2 text-[1.75rem] font-extrabold text-ink";

interface Props {
  error: unknown;
  retry: () => void;
}

export default function PipTripped({ error, retry }: Props) {
  useEffect(() => {
    // For a grown-up with DevTools open; no reporting service is used.
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col justify-center gap-4 p-2" role="alert">
      <div className="flex min-h-[72px] items-center gap-2">
        <Pip mood="surprised" />
        <SpeechBubble text="Pip tripped! Tap to try again." />
      </div>
      <button type="button" onClick={() => retry()} className={`${BUTTON} chunky-primary h-24`} autoFocus>
        Try again <span aria-hidden="true">➜</span>
      </button>
      <Link href="/" className={`${BUTTON} chunky-surface h-16`}>
        <span aria-hidden="true">🏠</span> Home
      </Link>
    </main>
  );
}
