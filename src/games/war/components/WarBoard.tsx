import { useEffect, useState } from "react";
import { Swords } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { cardId } from "@/lib/cards";
import { CardStack } from "@/components/game/CardStack";
import { PlayingCard } from "@/components/game/PlayingCard";
import { cardName } from "@/components/game/cardName";
import { useKeys } from "@/hooks/useKeys";
import { cardCount, type Player } from "../logic/engine";
import { useWar } from "../store";
import { WAR_KEYS } from "./keys";
import { usePlayerNames } from "@/hooks/usePlayerNames";

const COLLECT_MS = 1100;
const SWEEP_MS = 750;
const AUTO_MS = 450;

type WarBoardProps = {
  /** Sides this device turns cards for. */
  mine: readonly Player[];
};

function Stakes({ player, away }: { player: Player; away: number }) {
  const stakes = useWar((state) => state.stakes[player]);
  const t = useMessages();
  const from = player === "dark" ? "-7rem" : "7rem";
  return (
    <div
      className="flex min-h-28 items-center justify-center transition-[translate,opacity] duration-300 sm:min-h-32"
      style={away ? { translate: `0 ${away * 9}rem`, opacity: 0 } : undefined}
    >
      {stakes.map((stake, index) => (
        <span key={cardId(stake.card)} className={index === 0 ? "" : "-ml-12 sm:-ml-14"}>
          <PlayingCard
            card={stake.up ? stake.card : null}
            label={stake.up ? cardName(t, stake.card) : t.cards.back}
            className="w-18 sm:w-22"
            motion="deal"
            from={{ x: "0", y: from, r: player === "dark" ? "8deg" : "-8deg" }}
          />
        </span>
      ))}
    </div>
  );
}

export function WarBoard({ mine }: WarBoardProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const state = useWar();
  const { phase, taker, laid, winner, draw, auto, lay, collect, wars, rounds } = state;
  const [sweep, setSweep] = useState(false);
  const names: Record<Player, string> = { dark: players.dark, light: players.light };
  const over = Boolean(winner) || draw;
  const local = mine.length === 2;

  useEffect(() => {
    if (phase !== "won") return;
    const sweepTimer = window.setTimeout(() => setSweep(true), SWEEP_MS);
    const collectTimer = window.setTimeout(() => {
      collect();
      setSweep(false);
    }, COLLECT_MS);
    return () => {
      window.clearTimeout(sweepTimer);
      window.clearTimeout(collectTimer);
    };
  }, [phase, rounds, collect]);

  useEffect(() => {
    if (!auto || over || phase === "won") return;
    const waiting = mine.filter((player) => !laid[player]);
    if (waiting.length === 0) return;
    const timer = window.setTimeout(() => {
      for (const player of waiting) lay(player);
    }, AUTO_MS);
    return () => window.clearTimeout(timer);
  }, [auto, over, phase, laid, mine, lay]);

  useKeys(
    local
      ? { [WAR_KEYS.dark]: () => lay("dark"), [WAR_KEYS.light]: () => lay("light") }
      : { " ": () => mine[0] && lay(mine[0]), enter: () => mine[0] && lay(mine[0]) },
  );

  const away = sweep && taker ? (taker === "dark" ? -1 : 1) : 0;
  const pile = (player: Player) => {
    const controlled = mine.includes(player);
    const count = state.piles[player].length;
    return (
      <div className="flex items-center gap-4">
        <CardStack
          count={count}
          label={fill(t.war.pile, { name: names[player], n: count })}
          className="w-16 sm:w-20"
          onClick={controlled ? () => lay(player) : undefined}
          disabled={over || phase === "won" || laid[player] || count === 0}
        />
        <div className="flex flex-col gap-1">
          <span className="font-display text-lg">
            {fill(t.war.count, { name: names[player], n: cardCount(state, player) })}
          </span>
          {controlled && !over ? (
            <span className={`text-sm ${laid[player] || phase === "won" ? "text-muted-foreground" : "text-primary font-display animate-pulse-target"}`}>
              {t.war.flip}
              {local ? ` (${WAR_KEYS[player].toUpperCase()})` : ""}
            </span>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-secondary surface-raised mx-auto flex w-full max-w-2xl flex-col gap-2 rounded-[2rem] p-4 text-secondary-foreground sm:p-6">
      {pile("dark")}
      <div className="bg-background/15 hole-3d relative flex flex-col rounded-3xl px-2 py-3 text-[1.4rem]">
        <Stakes player="dark" away={away} />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {phase === "war" ? (
            <span key={wars} className="animate-pop bg-primary text-primary-foreground tile-3d font-display flex items-center gap-2 rounded-full px-5 py-2 text-2xl">
              <Swords className="size-6" aria-hidden />
              {t.war.war}
            </span>
          ) : phase === "won" && taker ? (
            <span key={`${rounds}-won`} className="animate-pop bg-accent text-accent-foreground tile-3d font-display rounded-full px-5 py-2 text-lg">
              {fill(t.war.takes, {
                name: names[taker],
                n: state.stakes.dark.length + state.stakes.light.length,
              })}
            </span>
          ) : null}
        </div>
        <Stakes player="light" away={away} />
      </div>
      {pile("light")}
    </div>
  );
}
