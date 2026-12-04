import { Bot } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { Button } from "@/components/ui/Button";
import { GameShell } from "@/components/game/GameShell";
import { useAutoDeal } from "@/hooks/useAutoDeal";
import { MAX_ROUNDS, type Player } from "../logic/engine";
import { WAR_SIDES, useWar } from "../store";
import { WarBoard } from "./WarBoard";
import { WAR_KEYS } from "./keys";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type WarGameProps = {
  onMenu: () => void;
};

const BOTH: readonly Player[] = ["dark", "light"];
const ONLY: Record<Player, readonly Player[]> = { dark: ["dark"], light: ["light"] };

export function WarGame({ onMenu }: WarGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const { mySide } = useOnlineSeat(WAR_SIDES);
  const winner = useWar((state) => state.winner);
  const draw = useWar((state) => state.draw);
  const rounds = useWar((state) => state.rounds);
  const gameId = useWar((state) => state.gameId);
  const auto = useWar((state) => state.auto);
  const pendingStart = useWar((state) => state.pendingStart);
  const newGame = useWar((state) => state.newGame);
  const begin = useWar((state) => state.begin);
  const toggleAuto = useWar((state) => state.toggleAuto);
  useAutoDeal(pendingStart, begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body:
          rounds >= MAX_ROUNDS
            ? fill(t.war.winLimit, { name: names[winner], n: MAX_ROUNDS })
            : fill(t.war.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.war.draw }
      : null;

  return (
    <GameShell
      online={mySide ? { you: names[mySide] } : undefined}
      title={t.lobby.war}
      turn={fill(t.war.round, { n: rounds + 1 })}
      tone="accent"
      detail={
        mySide
          ? t.online.together
          : fill(t.war.keys, {
              dark: WAR_KEYS.dark.toUpperCase(),
              light: WAR_KEYS.light.toUpperCase(),
 berry: players.dark,
 pebble: players.light,
            })
      }
      busy={pendingStart}
      canUndo={false}
      onUndo={() => undefined}
      onNewGame={newGame}
      onMenu={onMenu}
      rules={t.war.rules.map((rule) => fill(rule, { n: MAX_ROUNDS }))}
      extra={
        <Button
          variant={auto ? "secondary" : "ghost"}
          aria-pressed={auto}
          className="self-start"
          onClick={toggleAuto}
        >
          <Bot className="size-4" aria-hidden />
          {t.war.auto}
        </Button>
      }
      win={pendingStart ? null : win}
    >
      <WarBoard key={gameId} mine={mySide ? ONLY[mySide] : BOTH} />
    </GameShell>
  );
}
