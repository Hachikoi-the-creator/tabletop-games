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
  return (
    <svg viewBox="0 0 24 120" className={className} aria-hidden>
      <path
        d="M12 74 L23 102 L20 118 L12 110 L4 118 L1 102 Z"
        className={flights[tone]}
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
      {[27, 33, 39, 45].map((y) => (
        <path
          key={y}
          d={`M8.5 ${y} H15.5`}
          className="stroke-background"
          strokeOpacity="0.6"
          strokeWidth="1.2"
        />
      ))}
      <path d="M12 0 L10.4 21 H13.6 Z" className="fill-foreground" />
    </svg>
  );
}
