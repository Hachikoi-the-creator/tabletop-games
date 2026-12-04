import type { ReactNode } from "react";
import type { Card } from "@/lib/cards";
import { PlayingCard, type CardMotion } from "./PlayingCard";

type CardStackProps = {
  count: number;
  label: string;
  /** Shows this card face up on top. Leave out for a face-down pile. */
  top?: Card | null;
  /** Changes whenever a new card lands on top, to replay its motion. */
  topKey?: string | number;
  topMotion?: CardMotion;
  from?: { x: string; y: string; r?: string };
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  /** Rendered over the stack, e.g. a slap or a highlight. */
  children?: ReactNode;
};

const LAYERS = 3;

/** A pile with visible depth: a few offset cards under the top one and a count badge. */
export function CardStack({
  count,
  label,
  top = null,
  topKey,
  topMotion = null,
  from,
  onClick,
  disabled,
  className = "w-16",
  children,
}: CardStackProps) {
  const under = Math.min(Math.max(count - 1, 0), LAYERS);
  const content = (
    <>
      {count === 0 ? (
        <span className="border-border block aspect-[5/7] w-full rounded-[0.6rem] border-2 border-dashed" />
      ) : (
        <>
          {Array.from({ length: under }, (_, layer) => (
            <span
              key={layer}
              className="absolute inset-0"
              style={{ transform: `translate(${(under - layer) * 2}px, ${(under - layer) * 3}px)` }}
            >
              <PlayingCard className="w-full" />
            </span>
          ))}
          <span className="relative block">
            <PlayingCard
              key={topKey}
              card={top}
              className="w-full"
              motion={topMotion}
              from={from}
            />
          </span>
        </>
      )}
      {count > 0 ? (
        <span className="bg-foreground text-background font-display absolute -right-2 -bottom-2 z-10 min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs">
          {count}
        </span>
      ) : null}
      {children}
    </>
  );
  if (!onClick)
    return (
      <span className={`relative block shrink-0 ${className}`} role="img" aria-label={label}>
        {content}
      </span>
    );
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`focus-visible:ring-accent relative block shrink-0 rounded-[0.6rem] transition-[translate] duration-200 enabled:hover:-translate-y-1 enabled:active:translate-y-px focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default ${className}`}
    >
      {content}
    </button>
  );
}
