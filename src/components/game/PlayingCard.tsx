import type { CSSProperties } from "react";
import { Sparkles } from "lucide-react";
import { SUIT_SYMBOLS, isRed, rankLabel, type Card } from "@/lib/cards";

export type CardMotion = "deal" | "flip" | null;

type PlayingCardProps = {
  /** Leave out or pass null to show the back. */
  card?: Card | null;
  /** Read by screen readers. Defaults to nothing for decorative cards. */
  label?: string;
  /** Sizing classes. The card keeps a 5:7 shape and scales its text to its width. */
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  /** `deal` slides in from `from`; `flip` turns face up. Change the React key to replay it. */
  motion?: CardMotion;
  /** Where a dealt card starts, as CSS lengths relative to where it lands. */
  from?: { x: string; y: string; r?: string };
  /** Milliseconds to wait before the motion starts. */
  delay?: number;
};

function CardFace({ card }: { card: Card }) {
  const rank = rankLabel(card.rank);
  const suit = SUIT_SYMBOLS[card.suit];
  const court = card.rank === 1 || card.rank > 10;
  return (
    <span
      className={`bg-card tile-3d absolute inset-0 overflow-hidden rounded-[12cqw] ${isRed(card) ? "text-primary" : "text-foreground"}`}
    >
      <span className="bg-linear-to-br absolute inset-0 from-[color-mix(in_oklab,var(--shine)_35%,transparent)] to-transparent to-50%" />
      <span className="font-display absolute top-[5%] left-[8%] flex flex-col items-center text-[22cqw] leading-[0.95]">
        <span>{rank}</span>
        <span className="text-[18cqw]">{suit}</span>
      </span>
      <span className="font-display absolute right-[8%] bottom-[5%] flex rotate-180 flex-col items-center text-[22cqw] leading-[0.95]">
        <span>{rank}</span>
        <span className="text-[18cqw]">{suit}</span>
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        {court ? (
          <span className="border-current/25 font-display flex size-[56%] flex-col items-center justify-center rounded-[10cqw] border-2 text-[30cqw] leading-none">
            {rank}
            <span className="text-[20cqw]">{suit}</span>
          </span>
        ) : (
          <span className="text-[46cqw] leading-none drop-shadow-[0_2px_1px_color-mix(in_oklab,var(--shade)_25%,transparent)]">
            {suit}
          </span>
        )}
      </span>
    </span>
  );
}

export function CardBack() {
  return (
    <span className="bg-primary text-primary-foreground tile-3d absolute inset-0 flex items-center justify-center overflow-hidden rounded-[12cqw]">
      <span className="border-primary-foreground/35 absolute inset-[7%] rounded-[8cqw] border-2 border-dashed" />
      <span className="bg-linear-to-br absolute inset-0 from-[color-mix(in_oklab,var(--shine)_28%,transparent)] to-transparent to-55%" />
      <Sparkles className="relative size-[38%]" aria-hidden />
    </span>
  );
}

/** A standard playing card, face up or face down, that can be a button. */
export function PlayingCard({
  card = null,
  label,
  className = "w-16",
  onClick,
  disabled,
  selected = false,
  motion = null,
  from,
  delay = 0,
}: PlayingCardProps) {
  const style = {
    "--from-x": from?.x,
    "--from-y": from?.y,
    "--from-r": from?.r,
    animationDelay: delay ? `${delay}ms` : undefined,
  } as CSSProperties;
  const animation =
    motion === "deal" ? "animate-card-in" : motion === "flip" ? "animate-card-flip" : "";
  const body = (
    <span
      className={`relative block aspect-[5/7] w-full [container-type:inline-size] ${animation}`}
      style={style}
    >
      {card ? <CardFace card={card} /> : <CardBack />}
    </span>
  );
  if (!onClick)
    return (
      <span
        className={`relative block shrink-0 ${className}`}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        {body}
      </span>
    );
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected || undefined}
      disabled={disabled}
      onClick={onClick}
      className={`focus-visible:ring-accent relative block shrink-0 rounded-[0.6rem] transition-[translate] duration-200 enabled:hover:-translate-y-1.5 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default ${selected ? "-translate-y-2.5 ring-accent ring-2" : ""} ${className}`}
    >
      {body}
    </button>
  );
}
