interface Props {
  total: number;
  current: number;   // 0-based
}

// Dots before `current` are filled, and a dot pops as it fills. The dot at
// `current` has a thick ring. Dots never show right or wrong.
// P6: "N of 10" sits under the dots, in a fixed-width row so the dots never
// move when N changes (tabular digits, "10 of 10" at most).
export default function ProgressDots({ total, current }: Props) {
  const shown = Math.min(current + 1, total);
  return (
    <div className="flex flex-col items-center gap-0.5">
      <ol
        aria-label={`Item ${shown} of ${total}`}
        className="m-0 flex list-none items-center gap-2 p-0"
      >
        {Array.from({ length: total }, (_, i) => {
          const style =
            i < current
              ? "dot-fill border-2 border-ink bg-ink"
              : i === current
                ? "border-4 border-ink bg-sun"
                : "border-2 border-ink-soft bg-transparent";
          return <li key={i} aria-hidden="true" className={`h-3.5 w-3.5 rounded-full ${style}`} />;
        })}
      </ol>
      <span aria-hidden="true" className="text-[1rem] font-bold leading-none tabular-nums text-ink-soft">
        {shown} of {total}
      </span>
    </div>
  );
}
