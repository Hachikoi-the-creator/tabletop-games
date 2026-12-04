import { Hand } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { cardId } from "@/lib/cards";
import { Button } from "@/components/ui/Button";
import { CardStack } from "@/components/game/CardStack";
import { cardName } from "@/components/game/cardName";
import { useKeys } from "@/hooks/useKeys";
import { type Player } from "../logic/engine";
import { useSlapjack } from "../store";
import { SLAPJACK_KEYS } from "./keys";
import { usePlayerNames } from "@/hooks/usePlayerNames";

const tones: Record<Player, string> = {
  dark: "text-primary",
  light: "text-secondary",
};

type SlapjackBoardProps = {
  /** Sides this device plays for. */
  mine: readonly Player[];
};

export function SlapjackBoard({ mine }: SlapjackBoardProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const piles = useSlapjack((state) => state.piles);
  const center = useSlapjack((state) => state.center);
  const turn = useSlapjack((state) => state.turn);
  const winner = useSlapjack((state) => state.winner);
  const lastSlap = useSlapjack((state) => state.lastSlap);
  const beat = useSlapjack((state) => state.beat);
  const flip = useSlapjack((state) => state.flip);
  const slap = useSlapjack((state) => state.slap);
  const names: Record<Player, string> = { dark: players.dark, light: players.light };
  const local = mine.length === 2;
  const top = center.at(-1) ?? null;

  useKeys(
    local
      ? {
          [SLAPJACK_KEYS.dark.flip]: () => flip("dark"),
          [SLAPJACK_KEYS.dark.slap]: () => slap("dark"),
          [SLAPJACK_KEYS.light.flip]: () => flip("light"),
          [SLAPJACK_KEYS.light.slap]: () => slap("light"),
        }
      : {
          " ": () => mine[0] && slap(mine[0]),
          enter: () => mine[0] && flip(mine[0]),
        },
    !winner,
  );

  const seat = (player: Player) => {
    const controlled = mine.includes(player);
    const count = piles[player].length;
    const keys = SLAPJACK_KEYS[player];
    return (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <CardStack
            count={count}
            label={fill(t.slapjack.pile, { name: names[player], n: count })}
            className={`w-16 sm:w-20 ${turn === player && !winner ? "ring-accent rounded-[0.6rem] ring-4" : ""}`}
            onClick={controlled ? () => flip(player) : undefined}
            disabled={Boolean(winner) || turn !== player || count === 0}
          />
          <div className="flex flex-col">
            <span className="font-display text-lg">
              {fill(t.slapjack.count, { name: names[player], n: count })}
            </span>
            {controlled && turn === player && !winner ? (
              <span className="font-display text-sm">
                {t.slapjack.flip}
                {local ? ` (${keys.flip.toUpperCase()})` : ""}
              </span>
            ) : null}
          </div>
        </div>
        {controlled ? (
          <Button
            variant={player === "dark" ? "primary" : "secondary"}
            className="ring-secondary-foreground/50 px-6 py-4 text-lg ring-2"
            aria-label={fill(t.slapjack.slapAs, { name: names[player] })}
            disabled={Boolean(winner)}
            onClick={() => slap(player)}
          >
            <Hand className="size-6" aria-hidden />
            {t.slapjack.slap}
            {local ? ` (${keys.slap.toUpperCase()})` : ""}
          </Button>
        ) : null}
      </div>
    );
  };

  const fromTurner = turn === "dark" ? "5rem" : "-5rem";

  return (
    <div className="bg-secondary surface-raised text-secondary-foreground mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-[2rem] p-4 sm:p-6">
      {seat("dark")}
      <div className="bg-background/15 hole-3d relative flex min-h-48 items-center justify-center rounded-3xl py-5 text-[1.4rem]">
        <CardStack
          count={center.length}
          label={
            top
              ? `${fill(t.slapjack.center, { n: center.length })}: ${cardName(t, top)}`
              : fill(t.slapjack.center, { n: 0 })
          }
          top={top}
          topKey={top ? cardId(top) : undefined}
          topMotion="deal"
          from={{ x: "0", y: fromTurner, r: "12deg" }}
          className="w-24 sm:w-28"
        >
          {lastSlap ? (
            <span key={beat} className="animate-slap pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <Hand
                className={`size-20 drop-shadow-[0_6px_4px_color-mix(in_oklab,var(--shade)_45%,transparent)] ${tones[lastSlap.player]}`}
                fill="currentColor"
                style={{ stroke: "color-mix(in oklab, currentColor, var(--shade) 50%)" }}
                aria-hidden
              />
            </span>
          ) : null}
        </CardStack>
        {lastSlap ? (
          <p
            key={`say-${beat}`}
            className="animate-pop bg-card text-foreground tile-3d font-display absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full px-4 py-1.5 text-center text-sm whitespace-nowrap"
            aria-live="polite"
          >
            {lastSlap.good
              ? fill(t.slapjack.good, { name: names[lastSlap.player] })
              : lastSlap.cards === 0
                ? fill(t.slapjack.late, { name: names[lastSlap.player] })
                : fill(t.slapjack.bad, { name: names[lastSlap.player] })}
          </p>
        ) : null}
      </div>
      {seat("light")}
    </div>
  );
}
