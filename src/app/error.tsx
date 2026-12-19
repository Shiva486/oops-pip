"use client"; // Error boundaries must be Client Components

import PipTripped from "@/components/PipTripped";

// Catches a runtime error in any page under the root layout (P6).
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <PipTripped error={error} retry={retry} />;
}
