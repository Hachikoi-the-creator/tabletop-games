import { useId } from "react";
import { RADII, SEGMENTS } from "../logic/engine";
import { BOARD_SCALE } from "./geometry";

type DartboardProps = {
  className?: string;
};

function spot(radius: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
}

function wedge(inner: number, outer: number, from: number, to: number) {
  const r1 = inner * BOARD_SCALE;
  const r2 = outer * BOARD_SCALE;
  return `M${spot(r2, from)} A${r2} ${r2} 0 0 1 ${spot(r2, to)} L${spot(r1, to)} A${r1} ${r1} 0 0 0 ${spot(r1, from)} Z`;
}

const bands = [
  { inner: RADII.outerBull, outer: RADII.trebleInner, ring: false },
  { inner: RADII.trebleInner, outer: RADII.trebleOuter, ring: true },
  { inner: RADII.trebleOuter, outer: RADII.doubleInner, ring: false },
  { inner: RADII.doubleInner, outer: RADII.doubleOuter, ring: true },
];

export function Dartboard({ className = "" }: DartboardProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="-200 -200 400 400" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-depth`} cx="0.4" cy="0.32" r="0.7">
          <stop offset="0" style={{ stopColor: "var(--shine)", stopOpacity: 0.16 }} />
          <stop offset="0.55" style={{ stopColor: "var(--shine)", stopOpacity: 0 }} />
          <stop offset="0.85" style={{ stopColor: "var(--shade)", stopOpacity: 0.08 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.4 }} />
        </radialGradient>
      </defs>
      <circle r="200" className="fill-foreground" />
      {SEGMENTS.map((segment, index) => {
        const from = index * 18 - 9;
        const to = from + 18;
        const dark = index % 2 === 0;
        return (
          <g key={segment}>
            {bands.map((band) => (
              <path
                key={band.inner}
                d={wedge(band.inner, band.outer, from, to)}
                className={
                  band.ring
                    ? dark
                      ? "fill-primary"
                      : "fill-secondary"
                    : dark
                      ? "fill-foreground"
                      : "fill-muted"
                }
              />
            ))}
            <text
              x={Math.sin((index * 18 * Math.PI) / 180) * 186}
              y={-Math.cos((index * 18 * Math.PI) / 180) * 186}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-background font-display"
              fontSize="22"
              fontWeight="600"
            >
              {segment}
            </text>
          </g>
        );
      })}
      <circle r={RADII.outerBull * BOARD_SCALE} className="fill-secondary" />
      <circle r={RADII.bull * BOARD_SCALE} className="fill-primary" />
      <circle r="200" fill={`url(#${id}-depth)`} />
      <circle
        r="197"
        fill="none"
        style={{ stroke: "var(--shine)", strokeOpacity: 0.25 }}
        strokeWidth="4"
      />
      <g
        className="stroke-muted-foreground"
        strokeOpacity="0.55"
        strokeWidth="1"
        fill="none"
      >
        {[
          RADII.bull,
          RADII.outerBull,
          RADII.trebleInner,
          RADII.trebleOuter,
          RADII.doubleInner,
          RADII.doubleOuter,
        ].map((radius) => (
          <circle key={radius} r={radius * BOARD_SCALE} />
        ))}
        {SEGMENTS.map((segment, index) => (
          <path
            key={segment}
            d={`M${spot(RADII.outerBull * BOARD_SCALE, index * 18 - 9)} L${spot(BOARD_SCALE, index * 18 - 9)}`}
          />
        ))}
      </g>
    </svg>
  );
}
