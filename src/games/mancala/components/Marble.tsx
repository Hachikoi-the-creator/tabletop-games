import { useId } from "react";
import type { CSSProperties } from "react";

const TONES = [
  "var(--color-primary)",
  "var(--color-secondary)",
  "var(--color-accent)",
  "var(--color-muted-foreground)",
  "color-mix(in oklab, var(--color-primary), var(--color-accent))",
  "color-mix(in oklab, var(--color-secondary), var(--color-card) 30%)",
] as const;

const PATTERNS = ["swirl", "ribbon", "speckle", "clear", "onion"] as const;

type Pattern = (typeof PATTERNS)[number];

function Inside({ pattern, ink }: { pattern: Pattern; ink: string }) {
  switch (pattern) {
    case "swirl":
      return (
        <g style={{ fill: ink }}>
          <path d="M3 13.5C6 6 12.5 5.5 17 6.8 12.6 8.6 8.4 11.6 3 13.5Z" />
          <path d="M17 6.5C14.5 14 8 14.8 3.4 13.6 7.8 11.9 12 8.9 17 6.5Z" opacity={0.75} />
        </g>
      );
    case "ribbon":
      return (
        <g style={{ fill: ink }}>
          <path d="M1 8.2C6 11.6 13 4.6 19 8.6V11.2C13 7.4 6 14.4 1 10.8Z" />
          <path d="M1 13.4C6 15.6 12 11 19 13.8V14.8C12 12.2 6 17 1 14.6Z" opacity={0.6} />
        </g>
      );
    case "speckle":
      return (
        <g style={{ fill: ink }}>
          {[
            [6, 12, 1.2],
            [9.5, 8.5, 0.9],
            [13, 12.5, 1.4],
            [11, 15.5, 0.8],
            [14.5, 7.5, 0.7],
            [5.5, 7.5, 0.6],
            [8, 15, 0.6],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      );
    case "clear":
      return (
        <g style={{ fill: "var(--shine)" }} opacity={0.35}>
          <circle cx={12.5} cy={12} r={1.1} />
          <circle cx={8} cy={13.8} r={0.6} />
          <circle cx={13.6} cy={8.4} r={0.5} />
        </g>
      );
    case "onion":
      return (
        <g style={{ fill: "none", stroke: ink }} strokeWidth={1.6} strokeLinecap="round">
          <path d="M4.5 12.5C6 8 10 6.5 13.5 8" />
          <path d="M6.5 15C10 15.5 14 13 15 9.5" opacity={0.7} />
          <path d="M8 11C9.5 9.8 11.5 10 12.4 11.2" opacity={0.85} />
        </g>
      );
  }
}

/** A glass marble. `seed` picks its colors and pattern, so the same marble always looks the same. */
export function Marble({
  seed,
  className = "",
  style,
}: {
  seed: number;
  className?: string;
  style?: CSSProperties;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const tone = TONES[seed % TONES.length] ?? TONES[0];
  const ink = TONES[(seed * 5 + 2) % TONES.length] ?? TONES[1];
  const pattern = PATTERNS[(seed * 7 + 3) % PATTERNS.length] ?? "swirl";
  const glass = pattern === "clear" ? 0.72 : 1;
  return (
    <svg viewBox="0 0 20 20" className={`overflow-visible ${className}`} style={style} aria-hidden>
      <defs>
        <radialGradient id={`${id}-body`} cx="0.6" cy="0.66" r="0.7">
          <stop offset="0" style={{ stopColor: `color-mix(in oklab, ${tone}, var(--shine) 35%)` }} />
          <stop offset="0.55" style={{ stopColor: tone }} />
          <stop offset="1" style={{ stopColor: `color-mix(in oklab, ${tone}, var(--shade) 55%)` }} />
        </radialGradient>
        <radialGradient id={`${id}-depth`} cx="0.42" cy="0.38" r="0.62">
          <stop offset="0.6" style={{ stopColor: "var(--shade)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.45 }} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx={10} cy={10} r={9.2} />
        </clipPath>
      </defs>
      <ellipse cx={11} cy={19.2} rx={7} ry={1.6} style={{ fill: "var(--shade)", fillOpacity: 0.35 }} />
      <circle cx={10} cy={10} r={9.5} fill={`url(#${id}-body)`} opacity={glass} />
      <g clipPath={`url(#${id}-clip)`}>
        <Inside pattern={pattern} ink={ink} />
      </g>
      <circle cx={10} cy={10} r={9.5} fill={`url(#${id}-depth)`} />
      <path d="M12 16.6C14.8 15.8 16.4 13.6 16.7 11" fill="none" style={{ stroke: "var(--shine)", strokeOpacity: 0.4 }} strokeWidth={1.1} strokeLinecap="round" />
      <ellipse cx={6.8} cy={6.2} rx={3} ry={1.9} transform="rotate(-35 6.8 6.2)" style={{ fill: "var(--shine)", fillOpacity: 0.85 }} />
      <circle cx={9.6} cy={4.6} r={0.7} style={{ fill: "var(--shine)", fillOpacity: 0.7 }} />
      <circle cx={10} cy={10} r={9.5} fill="none" style={{ stroke: "var(--shade)", strokeOpacity: 0.3 }} strokeWidth={0.5} />
    </svg>
  );
}
