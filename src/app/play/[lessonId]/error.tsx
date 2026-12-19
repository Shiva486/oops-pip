"use client"; // Error boundaries must be Client Components

import PipTripped from "@/components/PipTripped";

// Catches a runtime error on the Play screen (P6). Retrying keeps the URL, so
// the same lesson (and ?seed, ?debug…) comes back.
export default function PlayError({ error, retry }: { error: unknown; retry: () => void }) {
  return <PipTripped error={error} retry={retry} />;
}
