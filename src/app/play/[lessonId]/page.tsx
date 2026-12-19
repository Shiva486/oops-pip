import { notFound } from "next/navigation";
import { Suspense } from "react";

import PlayPlaceholder from "@/components/PipPlaceholder";
import PlayScreen from "@/components/PlayScreen";
import { introForced, parseFlags } from "@/lib/flags";
import { PLAYABLE_LESSONS, isLessonId } from "@/lib/math/lessons";

// params and searchParams are Promises in this Next version. With Cache Components
// on (next.config.ts), they must be awaited inside <Suspense>, so the awaits live
// in a child component and the page itself stays static.
async function Play(props: PageProps<"/play/[lessonId]">) {
  const { lessonId } = await props.params;
  const searchParams = await props.searchParams;

  if (!isLessonId(lessonId) || !PLAYABLE_LESSONS.includes(lessonId)) notFound();

  return (
    <PlayScreen
      lessonId={lessonId}
      flags={parseFlags(searchParams)}
      intro={introForced(searchParams)}
    />
  );
}

export default function PlayPage(props: PageProps<"/play/[lessonId]">) {
  return (
    // P6: a still Pip at the real Pip's place, instead of an empty page.
    <Suspense fallback={<PlayPlaceholder />}>
      <Play {...props} />
    </Suspense>
  );
}
