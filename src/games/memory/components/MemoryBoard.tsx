import { useEffect } from "react";
import { Heart, Sparkles, Star } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { type IconName } from "../logic/engine";
import { useMemory } from "../store";

function picture(icon: IconName) {
  return `${import.meta.env.BASE_URL}images/memory/${icon}.png`;
}

const cheers: LucideIcon[] = [Heart, Star, Sparkles];

function MemoryCard({ index }: { index: number }) {
  const card = useMemory((state) => state.cards[index]);
  const pending = useMemory((state) => state.pending);
  const open = useMemory((state) => state.open);
  const last = useMemory((state) => state.last);
  const play = useMemory((state) => state.play);
  const t = useMessages();
  if (!card) return null;
  const shown = card.up || card.matched;
  const shaking = pending === "mismatch" && open.includes(index);
  const cheering =
    (pending === "match" && open.includes(index)) ||
    Boolean(last?.matched && last.indexes.includes(index));

  return (
    <button
      type="button"
      aria-label={
        shown
          ? fill(t.memory.cardUp, { n: index + 1, animal: t.memory.animals[card.icon] })
          : fill(t.memory.card, { n: index + 1 })
      }
      aria-pressed={shown}
      disabled={card.matched || card.up || pending !== null}
      onClick={() => play(index)}
      className={`focus-visible:ring-accent relative aspect-[3/4] transition-[translate] duration-200 [perspective:800px] enabled:hover:-translate-y-1 focus-visible:ring-2 focus-visible:outline-none ${shaking ? "animate-shake-head" : ""}`}
    >
      <span
        className={`relative block size-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] [transform-style:preserve-3d] ${shown ? "[transform:rotateY(180deg)]" : ""}`}
      >
        <span className="bg-primary text-primary-foreground tile-3d absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl [backface-visibility:hidden]">
          <span className="border-primary-foreground/35 absolute inset-[7%] rounded-xl border-2 border-dashed" />
          <span className="bg-linear-to-br from-[color-mix(in_oklab,var(--shine)_28%,transparent)] absolute inset-0 to-transparent to-55%" />
          <Sparkles className="relative size-8 drop-shadow-[0_2px_1px_color-mix(in_oklab,var(--shade)_40%,transparent)]" aria-hidden />
        </span>
        <span className="bg-card text-foreground tile-3d absolute inset-0 flex [transform:rotateY(180deg)] items-center justify-center rounded-2xl [backface-visibility:hidden]">
          <img
            src={picture(card.icon)}
            alt=""
            draggable={false}
            className={`size-[78%] object-contain drop-shadow-[0_3px_2px_color-mix(in_oklab,var(--shade)_35%,transparent)] select-none ${cheering ? "animate-pop" : ""}`}
          />
        </span>
      </span>
      {cheering ? (
        <>
          {cheers.map((Icon, cheer) => (
            <Icon
              key={cheer}
              className={`text-accent animate-cheer pointer-events-none absolute size-4 ${cheer === 0 ? "top-1 left-2" : cheer === 1 ? "top-1 right-2" : "bottom-2 left-1/2"}`}
              style={{ animationDelay: `${cheer * 90}ms` }}
              aria-hidden
            />
          ))}
          {Array.from({ length: 6 }, (_, dot) => (
            <span
              key={dot}
              className={`animate-cheer pointer-events-none absolute top-1/2 size-1.5 rounded-full ${dot % 3 === 0 ? "bg-primary" : dot % 3 === 1 ? "bg-secondary" : "bg-accent"}`}
              style={{
                left: `${12 + dot * 14}%`,
                animationDelay: `${dot * 50}ms`,
              }}
              aria-hidden
            />
          ))}
        </>
      ) : null}
    </button>
  );
}

export function MemoryBoard() {
  const cards = useMemory((state) => state.cards);
  const pending = useMemory((state) => state.pending);
  const open = useMemory((state) => state.open);
  const resolve = useMemory((state) => state.resolve);

  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(
      () => resolve(),
      pending === "match" ? 900 : 850,
    );
    return () => window.clearTimeout(timer);
  }, [pending, open, resolve]);

  return (
    <div className="mx-auto grid w-full max-w-xl grid-cols-4 gap-2 sm:gap-3">
      {cards.map((card, index) => (
        <MemoryCard key={`${card.icon}-${index}`} index={index} />
      ))}
    </div>
  );
}
