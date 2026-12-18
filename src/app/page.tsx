import LessonCard from "@/components/LessonCard";
import Pip from "@/components/Pip";
import SpeechBubble from "@/components/SpeechBubble";
import { LESSONS, PLAYABLE_LESSONS } from "@/lib/math/lessons";

// Home: Pip, the bubble, one card per playable lesson and the locked card.
// "Start here" goes on the first card. Mastery arrives in H6.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col gap-3 p-2">
      <div className="flex min-h-[72px] items-center gap-2">
        <Pip mood="wave" />
        <SpeechBubble text="Hi! I'm Pip. Can you check my math?" />
      </div>
      {PLAYABLE_LESSONS.map((id, i) => (
        <LessonCard key={id} lesson={LESSONS[id]} startHere={i === 0} />
      ))}
      <div className="flex min-h-[88px] items-center gap-3 rounded-2xl border-4 border-[var(--ink)] bg-white px-4 py-2 opacity-60">
        <span className="text-[40px] leading-none" aria-hidden="true">
          🔒
        </span>
        <span className="text-[24px] font-bold leading-tight">More tricks soon</span>
      </div>
    </main>
  );
}

