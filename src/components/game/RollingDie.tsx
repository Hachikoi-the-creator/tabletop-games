import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** Pip positions on a 3×3 grid, numbered 0–8 left to right, top to bottom. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Where each face sits on the cube. Opposite faces add up to seven, like a real die. */
const FACES: Record<number, string> = {
  1: "rotateY(0deg)",
  6: "rotateY(180deg)",
  2: "rotateY(90deg)",
  5: "rotateY(-90deg)",
  3: "rotateX(90deg)",
  4: "rotateX(-90deg)",
};

/** Cube turns (around X, then Y) that bring each face to the front. */
const SHOW: Record<number, readonly [number, number]> = {
  1: [0, 0],
  6: [0, 180],
  2: [0, -90],
  5: [0, 90],
  3: [-90, 0],
  4: [90, 0],
};

const TILT = "rotateX(-16deg) rotateY(20deg)";

type Pose = { x: number; y: number; ax: number; ay: number; az: number };

function pose({ x, y, ax, ay, az }: Pose) {
  return `translate3d(${x}px, ${y}px, 0) rotateZ(${az}deg) ${TILT} rotateX(${ax}deg) rotateY(${ay}deg)`;
}

function rest(value: number) {
  const [ax, ay] = SHOW[value] ?? [0, 0];
  return pose({ x: 0, y: 0, ax, ay, az: 0 });
}

function seeded(seed: number) {
  let state = (seed * 2654435761) % 4294967296;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Keyframes for a throw: the die flies in, bounces at each `bounces` share of
 * the time with smaller and smaller hops, spins less each time, and stops on `value`.
 */
function throwFrames(from: number, value: number, bounces: readonly number[], unit: number, random: () => number) {
  const [sx, sy] = SHOW[from] ?? [0, 0];
  const [fx, fy] = SHOW[value] ?? [0, 0];
  const ex = fx + 360 * (3 + Math.floor(random() * 2));
  const ey = fy + 360 * (2 + Math.floor(random() * 2)) * (random() < 0.5 ? -1 : 1);
  const sway = random() * 60 - 30;
  const spin = (t: number) => {
    const k = easeOut(t);
    return { ax: sx + (ex - sx) * k, ay: sy + (ey - sy) * k, az: (1 - k) * sway };
  };
  const drift = (t: number) => (1 - t) * unit * (random() * 1.6 - 0.8);
  const frames: (Keyframe & { offset: number })[] = [];
  const shadows: (Keyframe & { offset: number })[] = [];
  const push = (offset: number, x: number, y: number, easing: string) => {
    frames.push({ offset, transform: pose({ x, y, ...spin(offset) }), easing });
    const lift = Math.min(1, -y / (unit * 2.2));
    shadows.push({ offset, transform: `scale(${1 - lift * 0.5})`, opacity: 1 - lift * 0.7, easing });
  };
  const fall = "cubic-bezier(0.55, 0, 0.9, 0.45)";
  const rise = "cubic-bezier(0.1, 0.55, 0.45, 1)";
  push(0, -unit * 1.6, -unit * 2.4, fall);
  let previous = 0;
  bounces.forEach((at, index) => {
    if (index > 0) {
      const height = unit * 1.3 * 0.55 ** index;
      push((previous + at) / 2, drift(previous), -height, fall);
    }
    push(at, drift(at), 0, rise);
    previous = at;
  });
  push(1, 0, 0, "linear");
  return { frames, shadows };
}

type RollingDieProps = {
  value: number;
  /** Changes on every roll to throw the die again. */
  rollId: number;
  /** How long the throw lasts. */
  seconds: number;
  /** Shares of `seconds` at which the die hits the table, in order. */
  bounces: readonly number[];
  /** Width and height classes, for example `size-16`. */
  className?: string;
  label?: string;
};

/** A 3D die that is thrown, bounces around, and lands showing `value`. */
export function RollingDie({ value, rollId, seconds, bounces, className = "size-16", label }: RollingDieProps) {
  const cube = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const shown = useRef({ value, rollId });

  useLayoutEffect(() => {
    const previous = shown.current;
    shown.current = { value, rollId };
    const element = cube.current;
    if (rollId === previous.rollId || !element || prefersReducedMotion()) return;
    if (typeof element.animate !== "function") return;
    const unit = element.offsetWidth || 64;
    const { frames, shadows } = throwFrames(previous.value, value, bounces, unit, seeded(rollId));
    const duration = seconds * 1000;
    const flight = element.animate(frames, { duration, fill: "none" });
    const ground = shadow.current?.animate(shadows, { duration, fill: "none" });
    return () => {
      flight.cancel();
      ground?.cancel();
    };
  }, [value, rollId, seconds, bounces]);

  return (
    <span
      className={`relative inline-block shrink-0 [perspective:700px] ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span
        ref={shadow}
        className="absolute inset-x-[8%] -bottom-[14%] h-[22%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--shade)_45%,transparent),transparent)]"
      />
      <div ref={cube} className="@container relative size-full [transform-style:preserve-3d]" style={{ transform: rest(value) }}>
        {[0, 1, 2].map((core) => (
          <span
            key={core}
            className="bg-muted absolute inset-[3%]"
            style={{ transform: ["none", "rotateY(90deg)", "rotateX(90deg)"][core] }}
          />
        ))}
        {[1, 2, 3, 4, 5, 6].map((face) => (
          <span
            key={face}
            className="bg-card absolute inset-0 grid grid-cols-3 grid-rows-3 gap-[8%] rounded-[20%] p-[16%] [backface-visibility:hidden]"
            style={{
              transform: `${FACES[face]} translateZ(50cqw)`,
              boxShadow:
                "inset 0 0 0 1px color-mix(in oklab, var(--shade) 10%, transparent), inset 0 -0.35em 0.6em color-mix(in oklab, var(--shade) 14%, transparent), inset 0 0.25em 0.4em color-mix(in oklab, var(--shine) 40%, transparent)",
            }}
          >
            {Array.from({ length: 9 }, (_, cell) => (
              <span
                key={cell}
                className={`rounded-full ${PIPS[face]?.includes(cell) ? (face === 1 ? "piece-3d text-primary" : "piece-3d text-foreground") : ""}`}
              />
            ))}
          </span>
        ))}
      </div>
    </span>
  );
}
