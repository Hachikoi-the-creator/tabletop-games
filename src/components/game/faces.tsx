import { GroundShadow, SphereShade } from "./Shading";

type FaceProps = {
  className?: string;
};

export function RoundFace({ className = "" }: FaceProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`overflow-visible ${className}`}
      aria-hidden
    >
      <GroundShadow cx={40} cy={75} r={30} />
      <circle cx="40" cy="51" r="26" fill="currentColor" />
      <circle
        cx="40"
        cy="51"
        r="26"
        style={{ fill: "var(--shade)", fillOpacity: 0.35 }}
      />
      <circle cx="40" cy="46" r="26" fill="currentColor" />
      <circle
        cx="40"
        cy="46"
        r="20.5"
        fill="none"
        style={{ stroke: "var(--shade)", strokeOpacity: 0.16 }}
        strokeWidth="2"
      />
      <SphereShade cx={40} cy={46} r={26} />
      <circle cx="31" cy="44" r="3.2" className="fill-foreground" />
      <circle cx="49" cy="44" r="3.2" className="fill-foreground" />
      <circle cx="32" cy="43" r="1" style={{ fill: "var(--shine)" }} />
      <circle cx="50" cy="43" r="1" style={{ fill: "var(--shine)" }} />
      <path
        d="M32 54q8 8 16 0"
        fill="none"
        className="stroke-foreground"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BunnyFace({ className = "" }: FaceProps) {
  return (
    <svg
      viewBox="0 0 80 88"
      className={`overflow-visible ${className}`}
      aria-hidden
    >
      <GroundShadow cx={40} cy={82} r={28} />
      <ellipse
        cx="30"
        cy="20"
        rx="7"
        ry="16"
        fill="currentColor"
        className="twitch"
      />
      <ellipse
        cx="50"
        cy="20"
        rx="7"
        ry="16"
        fill="currentColor"
        className="twitch"
        style={{ animationDelay: "140ms" }}
      />
      <ellipse cx="30" cy="22" rx="3" ry="9" className="fill-background" />
      <ellipse cx="50" cy="22" rx="3" ry="9" className="fill-background" />
      <circle cx="40" cy="54" r="24" fill="currentColor" />
      <SphereShade cx={40} cy={54} r={24} />
      <circle cx="32" cy="52" r="3" className="fill-foreground" />
      <circle cx="48" cy="52" r="3" className="fill-foreground" />
      <circle cx="33" cy="51" r="0.9" style={{ fill: "var(--shine)" }} />
      <circle cx="49" cy="51" r="0.9" style={{ fill: "var(--shine)" }} />
      <ellipse cx="40" cy="60" rx="3.4" ry="2.3" className="fill-accent" />
    </svg>
  );
}

export function HoundFace({
  mark = false,
  className = "",
}: FaceProps & { mark?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`overflow-visible ${className}`}
      aria-hidden
    >
      <GroundShadow cx={40} cy={70} r={30} />
      <ellipse
        cx="16"
        cy="42"
        rx="12"
        ry="8"
        fill="currentColor"
        className="twitch"
      />
      <ellipse
        cx="64"
        cy="42"
        rx="12"
        ry="8"
        fill="currentColor"
        className="twitch"
        style={{ animationDelay: "180ms" }}
      />
      <circle cx="40" cy="42" r="24" fill="currentColor" />
      {mark ? <circle cx="54" cy="34" r="6" className="fill-accent" /> : null}
      <ellipse cx="40" cy="50" rx="10" ry="8" className="fill-background" />
      <SphereShade cx={40} cy={42} r={24} />
      <circle cx="32" cy="40" r="3" className="fill-foreground" />
      <circle cx="48" cy="40" r="3" className="fill-foreground" />
      <circle cx="33" cy="39" r="0.9" style={{ fill: "var(--shine)" }} />
      <circle cx="49" cy="39" r="0.9" style={{ fill: "var(--shine)" }} />
      <ellipse cx="40" cy="50" rx="2.2" ry="1.6" className="fill-foreground" />
    </svg>
  );
}
