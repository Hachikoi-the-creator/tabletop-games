import { useId } from "react";

type Part = { d: string; fill: string; shade?: boolean };

const COAT = {
  tan: "color-mix(in oklab, var(--color-accent) 70%, var(--shade))",
  lemon: "color-mix(in oklab, var(--color-accent) 85%, var(--shine))",
  brown: "color-mix(in oklab, var(--color-accent) 45%, var(--shade))",
  saddle: "color-mix(in oklab, var(--shade) 82%, var(--color-accent))",
  white: "color-mix(in oklab, var(--shine) 92%, var(--color-accent))",
  ear: "color-mix(in oklab, var(--color-accent) 38%, var(--shade))",
  hare: "color-mix(in oklab, var(--color-accent) 50%, var(--color-muted-foreground))",
  hareDark: "color-mix(in oklab, var(--color-accent) 35%, var(--shade))",
  pink: "color-mix(in oklab, var(--color-primary) 45%, var(--shine))",
  ink: "var(--shade)",
};

/** Draws each part, then lays a light-to-shadow gradient over it so the animal reads as rounded. */
function Body({ parts }: { parts: Part[] }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <>
      <defs>
        <radialGradient id={`${id}-volume`} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0" style={{ stopColor: "var(--shine)", stopOpacity: 0.28 }} />
          <stop offset="0.45" style={{ stopColor: "var(--shine)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.42 }} />
        </radialGradient>
      </defs>
      {parts.map((part, index) => (
        <g key={index}>
          <path d={part.d} style={{ fill: part.fill }} />
          {part.shade === false ? null : <path d={part.d} fill={`url(#${id}-volume)`} />}
        </g>
      ))}
    </>
  );
}

function Shadow() {
  return <ellipse cx={50} cy={93} rx={34} ry={5} style={{ fill: "var(--shade)", fillOpacity: 0.32 }} />;
}

function Eye({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r} style={{ fill: COAT.ink }} />
      <circle cx={cx - r * 0.35} cy={cy - r * 0.35} r={r * 0.35} style={{ fill: "var(--shine)" }} />
    </>
  );
}

/** A sitting beagle-type hound in profile, facing right, wearing a collar in player 1's color. */
export function Hound({ variant = 0, className = "" }: { variant?: number; className?: string }) {
  const coat = [COAT.tan, COAT.lemon, COAT.brown][variant % 3] ?? COAT.tan;
  return (
    <svg viewBox="0 0 100 100" className={`overflow-visible ${className}`} aria-hidden>
      <Shadow />
      <path d="M27 72C17 64 14 52 19 40" fill="none" style={{ stroke: coat }} strokeWidth={5.5} strokeLinecap="round" />
      <path d="M19.5 41.5C18 37 19 34 21 32" fill="none" style={{ stroke: COAT.white }} strokeWidth={5} strokeLinecap="round" />
      <Body
        parts={[
          { d: "M24 90C18 72 24 53 41 48C56 44 66 55 66 71L65 90Z", fill: coat },
          { d: "M27 69C27 56 35 49 46 48C53 48 58 52 59 57C47 56 36 61 27 69Z", fill: COAT.saddle },
          { d: "M22 90C22 84 28 81 36 82C44 83 46 88 45 90Z", fill: coat },
          { d: "M54 52C64 56 69 70 67 90L57 90C59 75 57 62 50 56Z", fill: COAT.white },
          { d: "M48 72L50 91L56 91L56 72Z", fill: COAT.white },
          { d: "M58 70L61 91L67 91L65 70Z", fill: COAT.white },
          { d: "M50 40C50 28 58 21 66 22C73 23 76 28 76 33L71 46C64 49 54 48 50 40Z", fill: coat },
          { d: "M68 30C77 28 85 32 86 38C87 44 81 47 73 46L66 44Z", fill: COAT.white },
          { d: "M57 27C49 29 46 41 50 52C54 55 59 51 59 45C60 38 61 31 57 27Z", fill: COAT.ear },
        ]}
      />
      <path d="M65 22C67 26 69 30 72 33" fill="none" style={{ stroke: COAT.white }} strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={85} cy={37.5} rx={3.2} ry={2.6} style={{ fill: COAT.ink }} />
      <path d="M86 42C82 45 77 45 74 44" fill="none" style={{ stroke: COAT.ink, strokeOpacity: 0.5 }} strokeWidth={1} strokeLinecap="round" />
      <Eye cx={67.5} cy={31} r={2.3} />
      <path d="M50 46C57 51 66 51 71 46" fill="none" className="stroke-primary" strokeWidth={4.5} strokeLinecap="round" />
      <circle cx={61} cy={52} r={2.6} className="fill-accent" style={{ stroke: COAT.ink, strokeOpacity: 0.4 }} strokeWidth={0.8} />
    </svg>
  );
}

/** A sitting brown hare in profile, facing left, with long black-tipped ears. */
export function Hare({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`overflow-visible ${className}`} aria-hidden>
      <Shadow />
      <Body
        parts={[
          { d: "M44 35C45 18 53 6 60 6C64 8 61 22 52 37Z", fill: COAT.hareDark },
          { d: "M56 8C59 6 62 7 61 11C59 10 57 9 56 8Z", fill: COAT.ink, shade: false },
          { d: "M38 34C35 16 40 3 46 2C51 4 50 20 46 36Z", fill: COAT.hare },
          { d: "M41 29C39 17 42 8 45.5 6C48 9 47 20 45 31Z", fill: COAT.pink, shade: false },
          { d: "M43 3.5C45 1.5 48 2.2 47.6 5.6C46 5 44.4 4.4 43 3.5Z", fill: COAT.ink, shade: false },
          { d: "M30 90C22 76 26 58 40 52C55 46 70 55 72 71C73 81 69 89 63 90Z", fill: COAT.hare },
          { d: "M30 84C29 72 34 64 41 63C39 71 39 80 42 90L33 90Z", fill: COAT.white },
          { d: "M32 66L29 90L36 90L39 66Z", fill: COAT.hare },
          { d: "M38 90C38 86 46 84 58 85C66 86 70 88 68 91L40 91Z", fill: COAT.hareDark },
          { d: "M19 44C18 35 25 28 34 28C43 28 48 35 47 43C46 51 38 55 30 54C24 53 20 50 19 44Z", fill: COAT.hare },
          { d: "M19 45C19 41 22 39 26 40C27 44 25 48 21 49Z", fill: COAT.white },
        ]}
      />
      <circle cx={73} cy={73} r={6.5} style={{ fill: COAT.white }} />
      <ellipse cx={18.6} cy={43} rx={2} ry={1.6} style={{ fill: COAT.pink }} />
      <Eye cx={30} cy={38} r={3} />
      <g fill="none" style={{ stroke: COAT.ink, strokeOpacity: 0.45 }} strokeWidth={0.6} strokeLinecap="round">
        <path d="M21 45C15 44 10 45 6 47" />
        <path d="M21 46C15 47 11 49 8 52" />
        <path d="M22 44C17 41 12 40 8 41" />
      </g>
    </svg>
  );
}
