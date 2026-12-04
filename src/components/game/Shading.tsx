import { useId } from "react";

type ShadeProps = {
  cx: number;
  cy: number;
  r: number;
};

function useSvgId() {
  return useId().replace(/[^a-zA-Z0-9_-]/g, "");
}

/** Gloss and edge shading laid over a round SVG shape so it reads as a ball. */
export function SphereShade({ cx, cy, r }: ShadeProps) {
  const id = useSvgId();
  return (
    <>
      <defs>
        <radialGradient id={`${id}-shine`} cx="0.36" cy="0.3" r="0.42">
          <stop offset="0" style={{ stopColor: "var(--shine)", stopOpacity: 0.65 }} />
          <stop offset="1" style={{ stopColor: "var(--shine)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="0.45" cy="0.38" r="0.64">
          <stop offset="0.55" style={{ stopColor: "var(--shade)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.38 }} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-shade)`} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-shine)`} />
    </>
  );
}

/** A soft contact shadow under a piece. */
export function GroundShadow({ cx, cy, r }: ShadeProps) {
  const id = useSvgId();
  return (
    <>
      <defs>
        <radialGradient id={`${id}-ground`}>
          <stop offset="0" style={{ stopColor: "var(--shade)", stopOpacity: 0.4 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <ellipse
        cx={cx}
        cy={cy}
        rx={r}
        ry={r * 0.24}
        fill={`url(#${id}-ground)`}
      />
    </>
  );
}
