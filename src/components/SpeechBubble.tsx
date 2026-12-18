interface Props {
  text: string | null;   // null shows three dots
}

const DOT_DELAYS = [0, 150, 300] as const;

// A polite live region, so a screen reader speaks each new line.
export default function SpeechBubble({ text }: Props) {
  return (
    <div
      aria-live="polite"
      className="flex min-h-16 min-w-0 flex-1 items-center rounded-2xl border-2 border-[var(--ink)] bg-[var(--bubble)] px-3 text-[22px] leading-[1.1]"
    >
      {text === null ? (
        <span role="status" aria-label="Pip is thinking" className="flex gap-2">
          {DOT_DELAYS.map((delay) => (
            <span
              key={delay}
              aria-hidden="true"
              className="h-3 w-3 rounded-full bg-[var(--ink)] motion-safe:animate-pulse"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      ) : (
        text
      )}
    </div>
  );
}
