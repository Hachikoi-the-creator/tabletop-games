import { useEffect, useRef, useState } from "react";
import { fill, useMessages } from "@/i18n";
import { placeStone, prefersReducedMotion, slideStone } from "@/lib/motion";
import { playSfx } from "@/lib/sound";
import {
  DARK_STORE,
  LIGHT_STORE,
  getLegalPits,
  ownsPit,
  pitLabel,
  type Player,
} from "../logic/engine";
import { useMancala } from "../store";
import { Marble } from "./Marble";
import { usePlayerNames } from "@/hooks/usePlayerNames";

const GOLDEN_ANGLE = 2.39996;

/** Where marble `index` rests, in percent of the bowl, piling outward from the middle like a real heap. */
function spot(index: number, tall: boolean) {
  const reach = Math.sqrt(index / (tall ? 24 : 12));
  const angle = index * GOLDEN_ANGLE;
  return {
    left: 50 + Math.cos(angle) * reach * (tall ? 30 : 32),
    top: 48 + Math.sin(angle) * reach * (tall ? 40 : 30),
  };
}

function Seeds({ pit, count, tall }: { pit: number; count: number; tall: boolean }) {
  const shown = Math.min(count, tall ? 24 : 12);
  return (
    <span className="pointer-events-none absolute inset-[8%]" aria-hidden>
      {Array.from({ length: shown }, (_, index) => {
        const { left, top } = spot(index, tall);
        return (
          <Marble
            key={index}
            seed={pit * 11 + index}
            className={`absolute -translate-1/2 ${tall ? "w-[34cqw]" : "w-[30cqw]"}`}
            style={{ left: `${left}%`, top: `${top}%`, zIndex: Math.round(top) }}
          />
        );
      })}
    </span>
  );
}

function Bowl({
  pit,
  count,
  label,
  legal,
  onPlay,
  tall = false,
}: {
  pit: number;
  count: number;
  label: string;
  legal: boolean;
  onPlay: (pit: number) => void;
  tall?: boolean;
}) {
  const className = `wood-bowl @container relative text-[1.1rem] transition-[translate,box-shadow] focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${tall ? "min-h-48 w-16 rounded-[2.5rem] sm:w-20" : "aspect-square w-full rounded-full"} ${legal ? "ring-accent/80 ring-2 enabled:hover:-translate-y-0.5" : ""}`;
  const body = (
    <>
      <Seeds pit={pit} count={count} tall={tall} />
      <span className="font-display bg-card/85 text-foreground tile-3d absolute bottom-[4%] left-1/2 z-[200] min-w-6 -translate-x-1/2 translate-y-1/2 rounded-full px-1.5 text-xs leading-5">
        {count}
      </span>
    </>
  );
  if (tall) {
    return (
      <div data-pit={pit} aria-label={label} className={className}>
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      data-pit={pit}
      aria-label={label}
      disabled={!legal}
      className={className}
      onClick={() => onPlay(pit)}
    >
      {body}
    </button>
  );
}

export function MancalaBoard() {
  const pits = useMancala((state) => state.pits);
  const turn = useMancala((state) => state.turn);
  const winner = useMancala((state) => state.winner);
  const locked = useMancala((state) => state.locked);
  const last = useMancala((state) => state.last);
  const flipped = useMancala((state) => state.flipped);
  const play = useMancala((state) => state.play);
  const unlock = useMancala((state) => state.unlock);
  const t = useMessages();
  const players = usePlayerNames();
  const boardRef = useRef<HTMLDivElement>(null);
  const stoneRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<{ id: number; pits: number[] } | null>(
    null,
  );
  const names: Record<Player, string> = {
    light: players.light,
    dark: players.dark,
  };
  const legal = new Set(getLegalPits(useMancala.getState()));
  const reducedMotion = prefersReducedMotion();
  let shown = pits;
  if (last && reducedMotion) shown = last.after;
  else if (last && frame?.id === last.id) shown = frame.pits;
  else if (last) {
    const pickedUp = last.before.slice();
    pickedUp[last.from] = 0;
    shown = pickedUp;
  }

  useEffect(() => {
    if (!locked) return;
    const timer = window.setTimeout(() => unlock(), 8000);
    return () => window.clearTimeout(timer);
  }, [locked, last, unlock]);

  useEffect(() => {
    if (!last || !locked) return;
    const settleSound = () => {
      if (useMancala.getState().winner) playSfx("win");
      else if (last.captured > 0) playSfx("capture");
    };
    if (prefersReducedMotion()) {
      settleSound();
      unlock();
      return;
    }
    const board = boardRef.current;
    const stone = stoneRef.current;
    if (!board || !stone) {
      unlock();
      return;
    }
    const picked = last.before.slice();
    picked[last.from] = 0;
    let cancelled = false;
    const center = (pit: number) => {
      const target = board.querySelector(`[data-pit="${pit}"]`);
      const bounds = board.getBoundingClientRect();
      if (!target) return { x: 0, y: 0 };
      const rect = target.getBoundingClientRect();
      return {
        x: rect.left - bounds.left + rect.width / 2 - 10,
        y: rect.top - bounds.top + rect.height / 2 - 10,
      };
    };
    const run = async () => {
      const origin = center(last.from);
      stone.style.opacity = "1";
      await placeStone(stone, origin.x, origin.y);
      const counts = picked.slice();
      const step = Math.max(
        80,
        Math.min(150, 1400 / Math.max(last.path.length, 1)),
      );
      for (const pit of last.path) {
        if (cancelled) return;
        const point = center(pit);
        await slideStone(stone, point.x, point.y, step);
        if (!cancelled) playSfx("seed", { volume: 0.6 });
        counts[pit] += 1;
        if (!cancelled) setFrame({ id: last.id, pits: counts.slice() });
      }
      stone.style.opacity = "0";
      if (cancelled) return;
      if (
        last.capturedFrom !== null ||
        counts.some((value, index) => value !== last.after[index])
      ) {
        await new Promise((resolve) => window.setTimeout(resolve, 160));
      }
      if (cancelled) return;
      setFrame({ id: last.id, pits: last.after });
      settleSound();
      unlock();
    };
    void run().catch(() => {
      stone.style.opacity = "0";
      if (!cancelled) {
        setFrame({ id: last.id, pits: last.after });
        unlock();
      }
    });
    return () => {
      cancelled = true;
      stone.style.opacity = "0";
    };
  }, [last, locked, unlock]);

  const bowl = (pit: number, player: Player) => (
    <Bowl
      key={pit}
      pit={pit}
      count={shown[pit] ?? 0}
      label={fill(t.mancala.pit, {
        name: names[player],
        n: pitLabel(pit),
        count: shown[pit] ?? 0,
      })}
      legal={!locked && !winner && legal.has(pit) && ownsPit(turn, pit)}
      onPlay={play}
    />
  );

  return (
    <div
      ref={boardRef}
      className={`wood relative rounded-[2.5rem] p-3 transition-transform duration-500 sm:p-5 ${flipped ? "rotate-180" : ""}`}
    >
      <p className="font-display text-primary-foreground pb-2 text-center">
        {names.dark}
      </p>
      <div className="flex items-stretch gap-2 sm:gap-3">
        <Bowl
          pit={DARK_STORE}
          count={shown[DARK_STORE] ?? 0}
          label={fill(t.mancala.store, {
            name: names.dark,
            count: shown[DARK_STORE] ?? 0,
          })}
          legal={false}
          onPlay={play}
          tall
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
          <div className="grid grid-cols-6 gap-2 pb-2 sm:gap-3">
            {[12, 11, 10, 9, 8, 7].map((pit) => bowl(pit, "dark"))}
          </div>
          <div className="grid grid-cols-6 gap-2 pb-2 sm:gap-3">
            {[0, 1, 2, 3, 4, 5].map((pit) => bowl(pit, "light"))}
          </div>
        </div>
        <Bowl
          pit={LIGHT_STORE}
          count={shown[LIGHT_STORE] ?? 0}
          label={fill(t.mancala.store, {
            name: names.light,
            count: shown[LIGHT_STORE] ?? 0,
          })}
          legal={false}
          onPlay={play}
          tall
        />
      </div>
      <p className="font-display text-primary-foreground pt-2 text-center">
        {names.light}
      </p>
      <div
        ref={stoneRef}
        className="pointer-events-none absolute top-0 left-0 z-[300] size-5 opacity-0"
        aria-hidden
      >
        <Marble seed={last?.from ?? 0} className="size-full" />
      </div>
    </div>
  );
}
