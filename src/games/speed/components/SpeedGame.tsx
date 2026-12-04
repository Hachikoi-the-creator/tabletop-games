import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { GameShell } from "@/components/game/GameShell";
import { useAutoDeal } from "@/hooks/useAutoDeal";
import { type Player } from "../logic/engine";
import { SPEED_SIDES, useSpeed } from "../store";
import { SpeedBoard } from "./SpeedBoard";
import { SPEED_KEYS } from "./keys";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type SpeedGameProps = {
  onMenu: () => void;
};

const BOTH: readonly Player[] = ["dark", "light"];
const ONLY: Record<Player, readonly Player[]> = { dark: ["dark"], light: ["light"] };

export function SpeedGame({ onMenu }: SpeedGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const { mySide } = useOnlineSeat(SPEED_SIDES);
  const winner = useSpeed((state) => state.winner);
  const draw = useSpeed((state) => state.draw);
  const gameId = useSpeed((state) => state.gameId);
  const pendingStart = useSpeed((state) => state.pendingStart);
  const newGame = useSpeed((state) => state.newGame);
  const begin = useSpeed((state) => state.begin);
  useAutoDeal(pendingStart, begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.speed.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.speed.tie }
      : null;

  return (
    <GameShell
      online={mySide ? { you: names[mySide] } : undefined}
      title={t.lobby.speed}
      turn={t.lobby.speedBlurb}
      tone="accent"
      detail={
        mySide
          ? t.online.together
          : fill(t.speed.keys, {
              dark: SPEED_KEYS.dark.join(" "),
              light: SPEED_KEYS.light.join(" "),
 berry: players.dark,
 pebble: players.light,
            })
      }
      busy={pendingStart}
      canUndo={false}
      onUndo={() => undefined}
      onNewGame={newGame}
      onMenu={onMenu}
      rules={t.speed.rules}
      win={pendingStart ? null : win}
    >
      <SpeedBoard
        key={gameId}
        mine={mySide ? ONLY[mySide] : BOTH}
        near={mySide ?? "light"}
      />
    </GameShell>
  );
}
