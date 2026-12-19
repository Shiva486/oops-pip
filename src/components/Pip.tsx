"use client";

import { useEffect, useState } from "react";

export type PipMood =
  | "wave"
  | "thinking"
  | "idle"
  | "surprised"
  | "curious"
  | "encouraging"
  | "happy"
  | "glowing";

// Where Pip looks (P4): up while thinking, down at the answer, or at the child.
export type PipLook = "up" | "down" | "child";

// The eight moods are the ones PlayScreen and RoundEnd use (05d, section 5d.3).
// They are drawn with five faces: idle, happy, thinking, puzzled and oops.
type Face = "idle" | "happy" | "thinking" | "puzzled" | "oops";
type Arm = "down" | "up" | "head";
// Body motion. "hop" squashes and stretches; "sway" is the mastery wave.
// Big motion is used only at feedback moments.
type Motion = "bob" | "hop" | "sway" | null;

interface Look {
  face: Face;
  smile: "small" | "wide";       // used by the idle and happy faces
  left: Arm;
  right: Arm;
  motion: Motion;
  star: boolean;                 // a star in the chest ring
  ring: boolean;                 // a glow ring around Pip
  cheeks: boolean;               // pink cheeks (the oops reaction)
}

const LOOKS: Record<PipMood, Look> = {
  idle: { face: "idle", smile: "small", left: "down", right: "down", motion: "bob", star: false, ring: false, cheeks: false },
  wave: { face: "idle", smile: "wide", left: "down", right: "up", motion: null, star: false, ring: false, cheeks: false },
  thinking: { face: "thinking", smile: "small", left: "down", right: "down", motion: null, star: false, ring: false, cheeks: false },
  surprised: { face: "oops", smile: "small", left: "head", right: "down", motion: null, star: false, ring: false, cheeks: true },
  curious: { face: "puzzled", smile: "small", left: "down", right: "down", motion: null, star: false, ring: false, cheeks: false },
  encouraging: { face: "idle", smile: "wide", left: "up", right: "up", motion: null, star: false, ring: false, cheeks: false },
  happy: { face: "happy", smile: "wide", left: "up", right: "up", motion: "hop", star: false, ring: false, cheeks: false },
  glowing: { face: "happy", smile: "wide", left: "down", right: "up", motion: "sway", star: true, ring: true, cheeks: false },
};

interface FaceStyle {
  tilt: number;     // degrees the head leans
  blink: boolean;   // random blinks and glances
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

// How far the eyes move for each gaze, in viewBox units. Thinking eyes are
// already drawn looking up, so "up" adds only a little.
const GAZE: Record<PipLook, { x: number; y: number }> = {
  up: { x: 1, y: -2 },
  down: { x: 0, y: 3 },
  child: { x: 0, y: 0 },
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

function ArmStub({ d, className }: { d: string; className?: string }) {
  return (
    <g className={className}>
      <path d={d} className={OUTLINE} strokeWidth={10} strokeLinecap="round" fill="none" />
      <path d={d} className="stroke-primary" strokeWidth={4} strokeLinecap="round" fill="none" />
    </g>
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

// The talking mouth: a small oval that opens and shuts while Pip speaks. With
// word boundaries, each new word remounts it (new key), restarting a one-shot
// open-shut; without them it loops. Under reduced motion it stays half open.
function TalkingMouth({ word }: { word: number | null }) {
  return (
    <ellipse
      key={word ?? "loop"}
      cx={50}
      cy={53}
      rx={5}
      ry={4}
      className={`fill-ink ${word === null ? "pip-talk-loop" : "pip-talk-word"}`}
    />
  );
}

// A five-point star centred near (50, 78), for the mastery mood.
const STAR =
  "M50 71.5 L51.9 75.9 L56.6 76.1 L52.9 79.1 L54.1 83.6 L50 81 L45.9 83.6 L47.1 79.1 L43.4 76.1 L48.1 75.9 Z";

// A four-point sparkle centred on (0, 0), placed with translate.
const SPARKLE = "M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z";

// Random idle life (P4): a blink every 3–6 s, sometimes a double blink, and
// now and then a short glance to one side. The timers live only in the
// browser, so the server render and the first client render match.
type Idle = { blink: number; double: boolean; glance: -1 | 0 | 1 };
const BLINK_MIN_MS = 3000;
const BLINK_MAX_MS = 6000;
const DOUBLE_BLINK_CHANCE = 0.25;
const GLANCE_CHANCE = 0.2;
const GLANCE_MS = 900;

function useIdleLife(active: boolean): Idle {
  const [idle, setIdle] = useState<Idle>({ blink: 0, double: false, glance: 0 });
  useEffect(() => {
    if (!active) return;
    let timer = 0;
    let glanceTimer = 0;
    const next = () => {
      // Display-only randomness: not game logic, so D7 (seeded Rng) does not apply.
      const wait = BLINK_MIN_MS + Math.random() * (BLINK_MAX_MS - BLINK_MIN_MS);
      timer = window.setTimeout(() => {
        const glance = Math.random() < GLANCE_CHANCE ? (Math.random() < 0.5 ? -1 : 1) : 0;
        setIdle((s) => ({ blink: s.blink + 1, double: Math.random() < DOUBLE_BLINK_CHANCE, glance }));
        if (glance !== 0) {
          glanceTimer = window.setTimeout(() => setIdle((s) => ({ ...s, glance: 0 })), GLANCE_MS);
        }
        next();
      }, wait);
    };
    next();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(glanceTimer);
    };
  }, [active]);
  return idle;
}


interface Props {
  mood: PipMood;
  size?: number;          // px at the phone scale, default 72. Drawn in rem, so it grows on larger screens.
  speaking?: boolean;     // P4: the mouth opens and shuts while Pip's line is spoken
  word?: number | null;   // P4: words spoken so far (boundary events), or null for a steady loop
  look?: PipLook;         // P4: where the eyes point
  sparkle?: boolean;      // P4: the aha reaction, a lit bulb and a sparkle
  listen?: number;        // P4: raised on each digit the child types; each change is one small nod
  still?: boolean;        // P6: no motion at all (the loading placeholder)
}

// Pip: one inline SVG of plain shapes, no image file. A wide violet head with a
// white face plate and dot eyes like the ten-frame dots, an antenna that leans
// right with a yellow bulb, a small body with a chest ring, arm stubs and feet.
// All motion is CSS keyframes on SVG groups (globals.css, "Pip motion"). Every
// animation is off under prefers-reduced-motion; the faces still change. The
// drawing never changes its own box, so nothing around it moves.
export default function Pip({
  mood,
  size = 72,
  speaking = false,
  word = null,
  look = "child",
  sparkle = false,
  listen = 0,
  still = false,
}: Props) {
  const shape = LOOKS[mood];
  const face = FACES[shape.face];
  const rem = `${size / 16}rem`;
  // Idle life runs only while Pip is calm: not talking and not reacting.
  const calm = !still && face.blink && !speaking && shape.motion !== "hop" && shape.motion !== "sway";
  const motion = still ? null : shape.motion;
  const idle = useIdleLife(calm);
  const gaze = GAZE[look];
  const glanceX = calm ? idle.glance * 3 : 0;
  const lit = face.lit || sparkle;
  // Pip is talking only in faces with a mouth that can open (thinking keeps its line).
  const talking = speaking && shape.face !== "thinking";

  return (
    <svg
      viewBox="0 0 100 100"
      style={{ width: rem, height: rem }}
      aria-hidden="true"
      focusable="false"
      overflow="visible"
      className="shrink-0"
    >
      {/* The body group carries the one-off reactions; a new mood remounts it so a reaction plays again. */}
      <g key={mood} className={`pip-body ${motion ? `pip-${motion}` : ""}`}>
        {shape.ring && <circle cx={50} cy={50} r={50} className="stroke-sun" strokeWidth={4} fill="none" />}
        <ArmStub d={LEFT_ARM[shape.left]} className={shape.left === "head" ? "pip-arm-to-head" : undefined} />
        <ArmStub d={RIGHT_ARM[shape.right]} className={shape.motion === "sway" ? "pip-wave-arm" : undefined} />
        <rect x={38} y={88} width={9} height={7} rx={3} className="fill-ink" />
        <rect x={53} y={88} width={9} height={7} rx={3} className="fill-ink" />
        <rect x={32} y={66} width={36} height={24} rx={8} className={`fill-primary ${OUTLINE}`} strokeWidth={4} />
        <circle
          cx={50}
          cy={78}
          r={7}
          className={`${shape.star ? "fill-sun" : "fill-surface"} ${OUTLINE}`}
          strokeWidth={3}
        />
        {shape.star && <path d={STAR} className="fill-ink" />}
        {/* The head: tilt (puzzled) on the outer group, a nod (listening) inside it. */}
        <g
          className="pip-tilt"
          style={{ transform: `rotate(${face.tilt}deg)`, transformOrigin: "50px 44px", transformBox: "view-box" }}
        >
          <g key={`nod-${listen}`} className={listen > 0 ? "pip-nod" : undefined}>
            <g className={still ? undefined : "pip-antenna"}>
              <path d="M56 20 L62 10" className={OUTLINE} {...LINE} />
              {lit && <circle cx={63} cy={8} r={9} className={`fill-sun ${sparkle ? "pip-bulb-glow" : ""}`} opacity={0.6} />}
              <circle
                cx={63}
                cy={8}
                r={5}
                className={`fill-sun ${OUTLINE} ${face.pulse ? "motion-safe:animate-pulse" : ""}`}
                strokeWidth={3}
              />
            </g>
            {sparkle && (
              <g transform="translate(80 12)">
                <path d={SPARKLE} className="pip-sparkle fill-sun stroke-sun-edge" strokeWidth={1} />
              </g>
            )}
            <rect x={12} y={20} width={76} height={46} rx={18} className={`fill-primary ${OUTLINE}`} strokeWidth={4} />
            <rect x={21} y={28} width={58} height={31} rx={12} className={`fill-surface ${OUTLINE}`} strokeWidth={3} />
            {shape.cheeks && (
              <>
                <ellipse cx={29} cy={50} rx={4} ry={2.5} className="fill-oops" opacity={0.75} />
                <ellipse cx={71} cy={50} rx={4} ry={2.5} className="fill-oops" opacity={0.75} />
              </>
            )}
            <g
              className="pip-gaze"
              style={{ transform: `translate(${gaze.x + glanceX}px, ${gaze.y}px)` }}
            >
              <g
                key={calm ? `blink-${idle.blink}` : "still"}
                className={calm && idle.blink > 0 ? (idle.double ? "pip-blink-double" : "pip-blink-once") : undefined}
              >
                <Eyes face={shape.face} />
              </g>
            </g>
            {talking ? <TalkingMouth word={word} /> : <Mouth face={shape.face} smile={shape.smile} />}
          </g>
        </g>
      </g>
    </svg>
  );
}

