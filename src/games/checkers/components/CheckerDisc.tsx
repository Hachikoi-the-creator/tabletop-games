import { useId } from "react";

const RX = 44;
const RY = 34;
const THICK = 11;

function Disc({ id, cy }: { id: string; cy: number }) {
  const side = `M${50 - RX} ${cy} A${RX} ${RY} 0 0 0 ${50 + RX} ${cy} L${50 + RX} ${cy + THICK} A${RX} ${RY} 0 0 1 ${50 - RX} ${cy + THICK} Z`;
  return (
    <g>
      <path d={side} fill="currentColor" />
      <path d={side} style={{ fill: "var(--shade)", fillOpacity: 0.42 }} />
      <g clipPath={`url(#${id}-side-${cy})`}>
        {Array.from({ length: 30 }, (_, index) => {
          const x = 50 - RX + index * ((RX * 2) / 29);
          return (
            <line
              key={index}
              x1={x}
              x2={x}
              y1={cy}
              y2={cy + RY + THICK}
              style={{ stroke: "var(--shade)", strokeOpacity: 0.28 }}
              strokeWidth={1.1}
            />
          );
        })}
        <path d={side} fill={`url(#${id}-band)`} />
      </g>
      <defs>
        <clipPath id={`${id}-side-${cy}`}>
          <path d={side} />
        </clipPath>
      </defs>
      <ellipse cx={50} cy={cy} rx={RX} ry={RY} fill="currentColor" />
      <ellipse cx={50} cy={cy} rx={RX} ry={RY} fill={`url(#${id}-top)`} />
      {[0.8, 0.56].map((scale) => (
        <g key={scale}>
          <ellipse
            cx={50}
            cy={cy + 0.9}
            rx={RX * scale}
            ry={RY * scale}
            fill="none"
            style={{ stroke: "var(--shine)", strokeOpacity: 0.32 }}
            strokeWidth={1.4}
          />
          <ellipse
            cx={50}
            cy={cy}
            rx={RX * scale}
            ry={RY * scale}
            fill="none"
            style={{ stroke: "var(--shade)", strokeOpacity: 0.3 }}
            strokeWidth={1.6}
          />
        </g>
      ))}
      <ellipse
        cx={50}
        cy={cy}
        rx={RX * 0.3}
        ry={RY * 0.3}
        style={{ fill: "var(--shade)", fillOpacity: 0.1 }}
      />
      <ellipse
        cx={50}
        cy={cy}
        rx={RX - 0.6}
        ry={RY - 0.6}
        fill="none"
        style={{ stroke: "var(--shine)", strokeOpacity: 0.4 }}
        strokeWidth={1.2}
      />
      <ellipse
        cx={35}
        cy={cy - RY * 0.45}
        rx={15}
        ry={6}
        transform={`rotate(-16 35 ${cy - RY * 0.45})`}
        fill={`url(#${id}-gloss)`}
      />
    </g>
  );
}

/** A turned wooden-style checker seen from slightly above, with a fluted edge. Kings are two stacked discs. */
export function CheckerDisc({
  king = false,
  className = "",
}: {
  king?: boolean;
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const top = king ? 34 : 44;
  return (
    <svg viewBox="0 0 100 100" className={`overflow-visible ${className}`} aria-hidden>
      <defs>
        <radialGradient id={`${id}-ground`}>
          <stop offset="0" style={{ stopColor: "var(--shade)", stopOpacity: 0.45 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={`${id}-band`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--shade)", stopOpacity: 0.35 }} />
          <stop offset="0.35" style={{ stopColor: "var(--shine)", stopOpacity: 0.18 }} />
          <stop offset="0.7" style={{ stopColor: "var(--shade)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.4 }} />
        </linearGradient>
        <radialGradient id={`${id}-top`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" style={{ stopColor: "var(--shine)", stopOpacity: 0.3 }} />
          <stop offset="0.55" style={{ stopColor: "var(--shine)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.28 }} />
        </radialGradient>
        <radialGradient id={`${id}-gloss`}>
          <stop offset="0" style={{ stopColor: "var(--shine)", stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: "var(--shine)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <ellipse cx={52} cy={92} rx={44} ry={9} fill={`url(#${id}-ground)`} />
      {king ? <Disc id={id} cy={50} /> : null}
      <Disc id={id} cy={top} />
      {king ? (
        <g transform={`translate(50 ${top}) scale(1 0.78)`}>
          <path
            d="M-15 7 L-17 -8 L-8 -1 L0 -12 L8 -1 L17 -8 L15 7 Z"
            transform="translate(0 1.2)"
            style={{ fill: "var(--shine)", fillOpacity: 0.35 }}
          />
          <path
            d="M-15 7 L-17 -8 L-8 -1 L0 -12 L8 -1 L17 -8 L15 7 Z"
            className="fill-accent"
            style={{ stroke: "var(--shade)", strokeOpacity: 0.45 }}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <circle cx={0} cy={-12} r={2} className="fill-accent" />
          <circle cx={-17} cy={-8} r={1.8} className="fill-accent" />
          <circle cx={17} cy={-8} r={1.8} className="fill-accent" />
        </g>
      ) : null}
    </svg>
  );
}
