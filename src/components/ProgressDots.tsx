interface Props {
  total: number;
  current: number;   // 0-based
}

// Dots before `current` are filled. The dot at `current` has a ring.
// Dots never show right or wrong.
export default function ProgressDots({ total, current }: Props) {
  return (
    <ol
      aria-label={`Item ${Math.min(current + 1, total)} of ${total}`}
      className="m-0 flex list-none items-center gap-2 p-0"
    >
      {Array.from({ length: total }, (_, i) => {
        const style =
          i < current
            ? "border-2 border-[var(--ink)] bg-[var(--ink)]"
            : i === current
              ? "border-4 border-[var(--ink)] bg-white"
              : "border-2 border-[var(--ink-secondary)] bg-transparent";
        return <li key={i} aria-hidden="true" className={`h-3.5 w-3.5 rounded-full ${style}`} />;
      })}
    </ol>
  );
}
