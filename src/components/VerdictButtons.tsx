import type { Verdict } from "@/lib/math/types";

interface Props {
  disabled: boolean;
  onVerdict: (v: Verdict) => void;
}

const BASE =
  "flex h-24 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl text-[28px] font-bold text-white disabled:opacity-50";

// Yes! is always on the left and blue. Oops! is always on the right and orange.
// Each button also differs by icon and word, so color is never the only cue.
export default function VerdictButtons({ disabled, onVerdict }: Props) {
  return (
    <div className="flex gap-3">
      <button
        type="button"
        disabled={disabled}
        aria-label="Yes, Pip is right"
        onClick={() => onVerdict("yes")}
        className={`${BASE} bg-[var(--yes)]`}
      >
        <span aria-hidden="true">👍</span> Yes!
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-label="Oops, Pip made a mistake"
        onClick={() => onVerdict("oops")}
        className={`${BASE} bg-[var(--oops)]`}
      >
        <span aria-hidden="true">🙈</span> Oops!
      </button>
    </div>
  );
}
