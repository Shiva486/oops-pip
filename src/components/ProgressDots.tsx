interface Props {
  total: number;
  current: number;   // 0-based
}

// Dots before `current` are filled, and a dot pops as it fills. The dot at
// `current` has a thick ring. Dots never show right or wrong.
export default function ProgressDots({ total, current }: Props) {
  return (
    <ol
      aria-label={`Item ${Math.min(current + 1, total)} of ${total}`}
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
  );
}
