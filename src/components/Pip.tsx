export type PipMood =
  | "wave"
  | "thinking"
  | "idle"
  | "surprised"
  | "curious"
  | "encouraging"
  | "happy"
  | "glowing";

type Eyes = "round" | "up" | "wide" | "arcs";
type Mouth = "small" | "wide" | "flat" | "round";
type Arm = "down" | "up" | "head";

interface Look {
  eyes: Eyes;
  mouth: Mouth;
  left: Arm;
  right: Arm;
  tilt: number;                 // degrees the head is turned
  blink: boolean;               // the antenna circle blinks
  motion: "bob" | "hop" | null; // a CSS animation on the whole drawing
  star: boolean;                // a star on the body
  ring: boolean;                // a ring around Pip
}

// One row per mood (05d, section 5d.3, "Pip drawing").
const LOOKS: Record<PipMood, Look> = {
  idle: { eyes: "round", mouth: "small", left: "down", right: "down", tilt: 0, blink: false, motion: "bob", star: false, ring: false },
  wave: { eyes: "round", mouth: "wide", left: "down", right: "up", tilt: 0, blink: false, motion: null, star: false, ring: false },
  thinking: { eyes: "up", mouth: "flat", left: "down", right: "down", tilt: 0, blink: true, motion: null, star: false, ring: false },
  surprised: { eyes: "wide", mouth: "round", left: "head", right: "down", tilt: 0, blink: false, motion: null, star: false, ring: false },
  curious: { eyes: "round", mouth: "small", left: "down", right: "down", tilt: 8, blink: false, motion: null, star: false, ring: false },
  encouraging: { eyes: "round", mouth: "wide", left: "up", right: "up", tilt: 0, blink: false, motion: null, star: false, ring: false },
  happy: { eyes: "arcs", mouth: "wide", left: "down", right: "down", tilt: 0, blink: false, motion: "hop", star: false, ring: false },
  glowing: { eyes: "arcs", mouth: "wide", left: "down", right: "down", tilt: 0, blink: false, motion: null, star: true, ring: true },
};

const MOTION_CLASS = { bob: "bob", hop: "hop" } as const;

const INK = "#1E293B";
const FILL = "#BFDBFE";
const GLOW = "#FDE68A";
const LINE = { stroke: INK, strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const LEFT_ARM: Record<Arm, string> = {
  down: "M30 72 L20 88",
  up: "M30 72 L10 50",
  head: "M30 72 L20 50",
};
const RIGHT_ARM: Record<Arm, string> = {
  down: "M70 72 L80 88",
  up: "M70 72 L90 50",
  head: "M70 72 L80 50",
};

const MOUTH_PATH: Record<Exclude<Mouth, "round">, string> = {
  small: "M43 50 Q50 56 57 50",
  wide: "M38 47 Q50 62 62 47",
  flat: "M43 52 L57 52",
};

const EYE_X = [38, 62] as const;

function EyesDrawing({ kind }: { kind: Eyes }) {
  if (kind === "arcs") {
    return EYE_X.map((x) => (
      <path key={x} d={`M${x - 6} 40 Q${x} 31 ${x + 6} 40`} fill="none" {...LINE} />
    ));
  }
  const radius = kind === "wide" ? 8 : 6;
  const cy = kind === "up" ? 35 : 38;
  return EYE_X.map((x) => <circle key={x} cx={x} cy={cy} r={radius} fill={INK} />);
}

function MouthDrawing({ kind }: { kind: Mouth }) {
  if (kind === "round") return <circle cx={50} cy={53} r={3.5} fill="none" {...LINE} />;
  return <path d={MOUTH_PATH[kind]} fill="none" {...LINE} />;
}

interface Props {
  mood: PipMood;
  size?: number;   // px, default 72
}

// Pip: one inline SVG of plain shapes, no image file.
export default function Pip({ mood, size = 72 }: Props) {
  const look = LOOKS[mood];
  const motionClass = look.motion ? MOTION_CLASS[look.motion] : undefined;

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      overflow="visible"
      className={motionClass}
    >
      {look.ring && <circle cx={50} cy={50} r={50} fill="none" stroke={GLOW} strokeWidth={4} />}
      <path d={LEFT_ARM[look.left]} fill="none" {...LINE} />
      <path d={RIGHT_ARM[look.right]} fill="none" {...LINE} />
      <rect x={30} y={66} width={40} height={26} rx={8} fill={FILL} {...LINE} />
      {look.star && (
        <text x={50} y={85} textAnchor="middle" fontSize={18} aria-hidden="true">
          ⭐
        </text>
      )}
      <g transform={`rotate(${look.tilt} 50 40)`}>
        <path d="M50 18 L50 10" fill="none" {...LINE} />
        <circle
          cx={50}
          cy={7}
          r={5}
          fill={GLOW}
          {...LINE}
          className={look.blink ? "motion-safe:animate-pulse" : undefined}
        />
        <rect x={18} y={18} width={64} height={44} rx={14} fill={FILL} {...LINE} />
        <EyesDrawing kind={look.eyes} />
        <MouthDrawing kind={look.mouth} />
      </g>
    </svg>
  );
}
