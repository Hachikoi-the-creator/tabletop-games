import { useId } from "react";

type DartProps = {
  tone: "primary" | "secondary";
  className?: string;
};

const flights = {
  primary: "fill-primary",
  secondary: "fill-secondary",
};

/** A dart pointing up, with its tip at the top center of the box. */
export function Dart({ tone, className = "" }: DartProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 24 120" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--shade)", stopOpacity: 0.45 }} />
          <stop offset="0.35" style={{ stopColor: "var(--shine)", stopOpacity: 0.6 }} />
          <stop offset="0.6" style={{ stopColor: "var(--shine)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.5 }} />
        </linearGradient>
      </defs>
      <path
        d="M12 74 L23 102 L20 118 L12 110 L4 118 L1 102 Z"
        className={flights[tone]}
      />
      <path
        d="M12 74 L23 102 L20 118 L12 110 Z"
        style={{ fill: "var(--shade)", fillOpacity: 0.22 }}
      />
      <path d="M12 76 V110" className="stroke-background" strokeWidth="1.2" />
      <rect
        x="11"
        y="54"
        width="2"
        height="26"
        rx="1"
        className="fill-muted-foreground"
      />
      <rect
        x="8.5"
        y="20"
        width="7"
        height="36"
        rx="3"
        className="fill-muted-foreground"
      />
      <rect
        x="8.5"
        y="20"
        width="7"
        height="36"
        rx="3"
        fill={`url(#${id}-metal)`}
      />
      {[27, 33, 39, 45].map((y) => (
        <path
          key={y}
          d={`M8.5 ${y} H15.5`}
          style={{ stroke: "var(--shade)", strokeOpacity: 0.35 }}
          strokeWidth="1.2"
        />
      ))}
      <path d="M12 0 L10.4 21 H13.6 Z" className="fill-foreground" />
      <path
        d="M12 0 L12 21 H13.6 Z"
        style={{ fill: "var(--shade)", fillOpacity: 0.3 }}
      />
    </svg>
  );
}
