import { useEffect } from "react";
import { fill, useMessages } from "@/i18n";
import { cardId } from "@/lib/cards";
import { CardStack } from "@/components/game/CardStack";
import { PlayingCard } from "@/components/game/PlayingCard";
import { cardName } from "@/components/game/cardName";
import { useKeys } from "@/hooks/useKeys";
import { PILES, cardsLeft, isStuck, pileFor, type PileIndex, type Player } from "../logic/engine";
import { useSpeed } from "../store";
import { SPEED_KEYS } from "./keys";
import { usePlayerNames } from "@/hooks/usePlayerNames";

const STALL_MS = 1000;

type SpeedBoardProps = {
  /** Sides this device plays for. */
  mine: readonly Player[];
  /** The side drawn at the bottom, nearest the player. */
  near: Player;
};

function Hand({ player, side, open, keys }: { player: Player; side: "top" | "bottom"; open: boolean; keys: string[] | null }) {
  const t = useMessages();
  const players = usePlayerNames();
  const state = useSpeed();
  const { hands, draws, winner, draw, play } = state;
  const names: Record<Player, string> = { dark: players.dark, light: players.light };
  const from = side === "top" ? "-4rem" : "4rem";
  const over = Boolean(winner) || draw;
  return (
    <div className={`flex items-end justify-center gap-3 ${side === "top" ? "flex-row-reverse" : ""}`}>
      <CardStack
        count={draws[player].length}
        label={fill(t.speed.draw, { name: names[player], n: draws[player].length })}
        className="w-12 sm:w-16"
      />
      <div
        className="flex gap-1.5 sm:gap-2"
        role="group"
        aria-label={fill(t.speed.hand, { name: names[player] })}
      >
        {hands[player].map((card, index) => {
          const playable = !over && pileFor(state, card) !== null;
          const key = keys?.[index];
          return (
            <span key={cardId(card)} className="relative">
              <PlayingCard
                card={open ? card : null}
                label={open ? fill(t.speed.play, { card: cardName(t, card) }) : t.cards.back}
                className={`w-14 sm:w-18 ${open && !playable ? "opacity-70" : ""}`}
                motion="deal"
                from={{ x: "-3rem", y: from, r: "-6deg" }}
                onClick={open ? () => play(player, index) : undefined}
                disabled={!playable}
              />
              {open && key ? (
                <span className="text-muted-foreground absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs">
                  {key}
                </span>
              ) : null}
            </span>
          );
        })}
      </div>
      <span className="font-display text-secondary-foreground self-center text-sm">
        {fill(t.speed.left, { name: names[player], n: cardsLeft(state, player) })}
      </span>
    </div>
  );
}

export function SpeedBoard({ mine, near }: SpeedBoardProps) {
  const t = useMessages();
  const state = useSpeed();
  const { centers, sides, lastPlay, stalls, play, stall } = state;
  const stuck = isStuck(state);
  const far: Player = near === "dark" ? "light" : "dark";
  const local = mine.length === 2;

  useEffect(() => {
    if (!stuck) return;
    const timer = window.setTimeout(stall, STALL_MS);
    return () => window.clearTimeout(timer);
  }, [stuck, stalls, stall]);

  const bindings: Record<string, () => void> = {};
  for (const player of mine) {
    const keys = local ? SPEED_KEYS[player] : SPEED_KEYS.dark;
    keys.forEach((key, index) => {
      bindings[key] = () => play(player, index);
    });
  }
  useKeys(bindings);

  const keysFor = (player: Player) =>
    !mine.includes(player) ? null : local ? SPEED_KEYS[player] : SPEED_KEYS.dark;

  const fromFor = (pile: PileIndex) => {
    if (!lastPlay || lastPlay.pile !== pile)
      return { x: pile === 0 ? "-6rem" : "6rem", y: "0", r: "0deg" };
    const fromNear = lastPlay.player === near;
    return { x: "0", y: fromNear ? "6rem" : "-6rem", r: fromNear ? "-10deg" : "10deg" };
  };

  return (
    <div className="bg-secondary surface-raised mx-auto flex w-full max-w-3xl flex-col gap-6 rounded-[2rem] p-4 pb-8 sm:p-6 sm:pb-10">
      <Hand player={far} side="top" open={local || mine.includes(far)} keys={keysFor(far)} />
      <div className="bg-background/15 hole-3d relative flex items-center justify-center gap-3 rounded-3xl px-2 py-4 text-[1.4rem] sm:gap-6">
        {PILES.map((pile) => {
          const top = centers[pile].at(-1) ?? null;
          const spare = (
            <CardStack
              key={`side-${pile}`}
              count={sides[pile].length}
              label={fill(t.speed.side, { n: sides[pile].length })}
              className="w-12 sm:w-16"
            />
          );
          const center = (
            <CardStack
              key={`center-${pile}`}
              count={centers[pile].length}
              label={fill(t.speed.pile, { card: top ? cardName(t, top) : "" })}
              top={top}
              topKey={top ? cardId(top) : undefined}
              topMotion="deal"
              from={fromFor(pile)}
              className="w-18 sm:w-24"
            />
          );
          return pile === 0 ? [spare, center] : [center, spare];
        })}
        {stuck ? (
          <p className="animate-pop bg-card text-foreground tile-3d font-display absolute -bottom-4 left-1/2 -translate-x-1/2 rounded-full px-4 py-1 text-sm whitespace-nowrap" aria-live="polite">
            {t.speed.stuck}
          </p>
        ) : null}
      </div>
      <Hand player={near} side="bottom" open={local || mine.includes(near)} keys={keysFor(near)} />
    </div>
  );
}
