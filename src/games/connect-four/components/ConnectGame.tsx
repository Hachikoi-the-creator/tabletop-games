import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { CONNECT_SIDES, useConnect } from "../store";
import { ConnectBoard } from "./ConnectBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type ConnectGameProps = {
  onMenu: () => void;
};

export function ConnectGame({ onMenu }: ConnectGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useConnect((state) => state.turn);
  const { mySide } = useOnlineSeat(CONNECT_SIDES);
  const winner = useConnect((state) => state.winner);
  const draw = useConnect((state) => state.draw);
  const past = useConnect((state) => state.past);
  const gameId = useConnect((state) => state.gameId);
  const pendingStart = useConnect((state) => state.pendingStart);
  const undo = useConnect((state) => state.undo);
  const newGame = useConnect((state) => state.newGame);
  const begin = useConnect((state) => state.begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.connect.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.connect.draw }
      : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.connect}
        turn={fill(t.common.turn, { name: names[turn] })}
        tone={turn === "dark" ? "primary" : "accent"}
        busy={pendingStart}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.connect.rules}
        win={pendingStart ? null : win}
      >
        <ConnectBoard key={gameId} />
      </GameShell>
      <FirstPlayerDialog
        open={pendingStart}
        choices={[
          { id: "dark", label: players.dark },
          { id: "light", label: players.light },
        ]}
        onChoose={(id) => begin(id === "light" ? "light" : "dark")}
      />
    </>
  );
}
