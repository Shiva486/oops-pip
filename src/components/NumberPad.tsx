"use client";

import { useEffect } from "react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

const MAX_DIGITS = 2;

type Key =
  | { kind: "digit"; digit: string }
  | { kind: "delete" }
  | { kind: "submit" };

const digit = (d: string): Key => ({ kind: "digit", digit: d });

// 4 columns by 3 rows, as in 02, section 2.1.
const KEYS: Key[] = [
  digit("1"), digit("2"), digit("3"), { kind: "delete" },
  digit("4"), digit("5"), digit("6"), digit("0"),
  digit("7"), digit("8"), digit("9"), { kind: "submit" },
];

// A third digit is ignored. A leading 0 is replaced by the next digit.
function addDigit(value: string, d: string): string {
  if (value === "0") return d;
  if (value.length >= MAX_DIGITS) return value;
  return value + d;
}

// Enter on a focused link or button belongs to that control, not to the pad.
function isControl(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest("a, button") !== null;
}

const KEY_BASE =
  "flex h-16 min-w-[76px] items-center justify-center rounded-2xl border-4 text-[28px] font-bold disabled:opacity-40";
const KEY_CLASS = `${KEY_BASE} border-[var(--ink)] bg-white`;
const SUBMIT_CLASS = `${KEY_BASE} border-[var(--next)] bg-[var(--next)] text-white`;

export default function NumberPad({ value, onChange, onSubmit }: Props) {
  // Digit keys, Backspace and Enter work on the window while the pad is mounted.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^[0-9]$/.test(event.key)) {
        onChange(addDigit(value, event.key));
      } else if (event.key === "Backspace") {
        onChange(value.slice(0, -1));
      } else if (event.key === "Enter") {
        if (event.repeat || isControl(event.target)) return;
        if (value !== "") onSubmit();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [value, onChange, onSubmit]);

  return (
    <div className="grid grid-cols-4 gap-3">
      {KEYS.map((key) => {
        if (key.kind === "digit") {
          return (
            <button
              key={key.digit}
              type="button"
              onClick={() => onChange(addDigit(value, key.digit))}
              className={KEY_CLASS}
            >
              {key.digit}
            </button>
          );
        }
        if (key.kind === "delete") {
          return (
            <button
              key="delete"
              type="button"
              aria-label="Delete"
              onClick={() => onChange(value.slice(0, -1))}
              className={KEY_CLASS}
            >
              ⌫
            </button>
          );
        }
        return (
          <button
            key="submit"
            type="button"
            aria-label="Check my answer"
            disabled={value === ""}
            onClick={onSubmit}
            className={SUBMIT_CLASS}
          >
            ✓
          </button>
        );
      })}
    </div>
  );
}
