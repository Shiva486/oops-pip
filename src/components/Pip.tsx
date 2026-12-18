export type PipMood =
  | "wave"
  | "thinking"
  | "idle"
  | "surprised"
  | "curious"
  | "encouraging"
  | "happy"
  | "glowing";

// The eight moods are the ones PlayScreen and RoundEnd use (05d, section 5d.3).
// They are drawn with five faces: idle, happy, thinking, puzzled and oops.
type Face = "idle" | "happy" | "thinking" | "puzzled" | "oops";
type Arm = "down" | "up" | "head";

interface Look {
  face: Face;
  smile: "small" | "wide";       // used by the idle and happy faces
  left: Arm;
  right: Arm;
  motion: "bob" | "hop" | null;  // a CSS animation on the whole drawing
  star: boolean;                 // a star in the chest ring
  ring: boolean;                 // a glow ring around Pip
}

const LOOKS: Record<PipMood, Look> = {
  idle: { face: "idle", smile: "small", left: "down", right: "down", motion: "bob", star: false, ring: false },
  wave: { face: "idle", smile: "wide", left: "down", right: "up", motion: null, star: false, ring: false },
  thinking: { face: "thinking", smile: "small", left: "down", right: "down", motion: null, star: false, ring: false },
  surprised: { face: "oops", smile: "small", left: "head", right: "down", motion: null, star: false, ring: false },
  curious: { face: "puzzled", smile: "small", left: "down", right: "down", motion: null, star: false, ring: false },
  encouraging: { face: "idle", smile: "wide", left: "up", right: "up", motion: null, star: false, ring: false },
  happy: { face: "happy", smile: "wide", left: "down", right: "down", motion: "hop", star: false, ring: false },
  glowing: { face: "happy", smile: "wide", left: "down", right: "down", motion: null, star: true, ring: true },
};

interface FaceStyle {
  tilt: number;     // degrees the head leans
  blink: boolean;   // the eyes close for a moment every 4 s
  lit: boolean;     // a glow behind the antenna bulb
  pulse: boolean;   // the antenna bulb pulses
}

const FACES: Record<Face, FaceStyle> = {
  idle: { tilt: 0, blink: true, lit: false, pulse: false },
  happy: { tilt: 0, blink: false, lit: true, pulse: false },
  thinking: { tilt: 0, blink: false, lit: false, pulse: true },
  puzzled: { tilt: 8, blink: true, lit: false, pulse: false },
  oops: { tilt: 0, blink: false, lit: false, pulse: false },
};

// Colors come from the theme tokens in globals.css (stroke-ink, fill-primary, ...).
const OUTLINE = "stroke-ink";
const LINE = { strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;

// Short arm stubs: a thick ink stroke with a thinner violet one on top.
const LEFT_ARM: Record<Arm, string> = {
  down: "M33 74 L24 85",
  up: "M33 74 L21 61",
  head: "M33 74 L15 56",
};
const RIGHT_ARM: Record<Arm, string> = {
  down: "M67 74 L76 85",
  up: "M67 74 L79 61",
  head: "M67 74 L85 56",
};

function ArmStub({ d }: { d: string }) {
  return (
    <>
      <path d={d} className={OUTLINE} strokeWidth={10} strokeLinecap="round" fill="none" />
      <path d={d} className="stroke-primary" strokeWidth={4} strokeLinecap="round" fill="none" />
    </>
  );
}

const EYE_X = [40, 60] as const;
const EYE_Y = 41;

function Eyes({ face }: { face: Face }) {
  switch (face) {
    case "happy":
      return EYE_X.map((x) => (
        <path key={x} d={`M${x - 5} ${EYE_Y + 2} Q${x} ${EYE_Y - 5} ${x + 5} ${EYE_Y + 2}`} className={OUTLINE} {...LINE} />
      ));
    case "thinking":
      return EYE_X.map((x) => <circle key={x} cx={x + 2} cy={EYE_Y - 4} r={4.5} className="fill-ink" />);
    case "puzzled":
      return (
        <>
          <circle cx={EYE_X[0]} cy={EYE_Y} r={3.5} className="fill-ink" />
          <circle cx={EYE_X[1]} cy={EYE_Y - 1} r={6} className="fill-ink" />
        </>
      );
    case "oops":
      return EYE_X.map((x) => (
        <g key={x}>
          <circle cx={x} cy={EYE_Y} r={6} className={`fill-surface ${OUTLINE}`} strokeWidth={3} />
          <circle cx={x} cy={EYE_Y} r={2} className="fill-ink" />
        </g>
      ));
    case "idle":
      return EYE_X.map((x) => <circle key={x} cx={x} cy={EYE_Y} r={5} className="fill-ink" />);
  }
}

const SMILE = { small: "M44 51 Q50 56 56 51", wide: "M41 50 Q50 59 59 50" } as const;

function Mouth({ face, smile }: { face: Face; smile: Look["smile"] }) {
  switch (face) {
    case "thinking":
      return <path d="M45 52 L55 52" className={OUTLINE} {...LINE} />;
    case "puzzled":
      return <path d="M44 54 L56 50" className={OUTLINE} {...LINE} />;
    case "oops":
      return <circle cx={50} cy={53} r={3} className={OUTLINE} {...LINE} strokeWidth={3} />;
    case "idle":
    case "happy":
      return <path d={SMILE[smile]} className={OUTLINE} {...LINE} />;
  }
}

// A five-point star centred near (50, 78), for the mastery mood.
const STAR =
  "M50 71.5 L51.9 75.9 L56.6 76.1 L52.9 79.1 L54.1 83.6 L50 81 L45.9 83.6 L47.1 79.1 L43.4 76.1 L48.1 75.9 Z";

interface Props {
  mood: PipMood;
  size?: number;   // px at the phone scale, default 72. Drawn in rem, so it grows on larger screens.
}

// Pip: one inline SVG of plain shapes, no image file. A wide violet head with a
// white face plate and dot eyes like the ten-frame dots, an antenna that leans
// right with a yellow bulb, a small body with a chest ring, arm stubs and feet.
export default function Pip({ mood, size = 72 }: Props) {
  const look = LOOKS[mood];
  const face = FACES[look.face];
  const rem = `${size / 16}rem`;

  return (
    <svg
      viewBox="0 0 100 100"
      style={{ width: rem, height: rem }}
      aria-hidden="true"
      focusable="false"
      overflow="visible"
      className={`shrink-0 ${look.motion ?? ""}`}
    >
      {look.ring && <circle cx={50} cy={50} r={50} className="stroke-sun" strokeWidth={4} fill="none" />}
      <ArmStub d={LEFT_ARM[look.left]} />
      <ArmStub d={RIGHT_ARM[look.right]} />
      <rect x={38} y={88} width={9} height={7} rx={3} className="fill-ink" />
      <rect x={53} y={88} width={9} height={7} rx={3} className="fill-ink" />
      <rect x={32} y={66} width={36} height={24} rx={8} className={`fill-primary ${OUTLINE}`} strokeWidth={4} />
      <circle
        cx={50}
        cy={78}
        r={7}
        className={`${look.star ? "fill-sun" : "fill-surface"} ${OUTLINE}`}
        strokeWidth={3}
      />
      {look.star && <path d={STAR} className="fill-ink" />}
      <g
        className="pip-tilt"
        style={{ transform: `rotate(${face.tilt}deg)`, transformOrigin: "50px 44px", transformBox: "view-box" }}
      >
        <path d="M56 20 L62 10" className={OUTLINE} {...LINE} />
        {face.lit && <circle cx={63} cy={8} r={9} className="fill-sun" opacity={0.6} />}
        <circle
          cx={63}
          cy={8}
          r={5}
          className={`fill-sun ${OUTLINE} ${face.pulse ? "motion-safe:animate-pulse" : ""}`}
          strokeWidth={3}
        />
        <rect x={12} y={20} width={76} height={46} rx={18} className={`fill-primary ${OUTLINE}`} strokeWidth={4} />
        <rect x={21} y={28} width={58} height={31} rx={12} className={`fill-surface ${OUTLINE}`} strokeWidth={3} />
        <g className={face.blink ? "pip-blink" : undefined}>
          <Eyes face={look.face} />
        </g>
        <Mouth face={look.face} smile={look.smile} />
      </g>
    </svg>
  );
}
