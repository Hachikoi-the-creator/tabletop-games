import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { pointName, type Player } from "../logic/engine";
import { GOMOKU_SIDES, useGomoku } from "../store";
import { GomokuBoard } from "./GomokuBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type GomokuGameProps = {
  onMenu: () => void;
};

export function GomokuGame({ onMenu }: GomokuGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useGomoku((state) => state.turn);
  const { mySide } = useOnlineSeat(GOMOKU_SIDES);
  const winner = useGomoku((state) => state.winner);
  const draw = useGomoku((state) => state.draw);
  const moves = useGomoku((state) => state.moves);
  const gameId = useGomoku((state) => state.gameId);
  const pendingStart = useGomoku((state) => state.pendingStart);
  const undo = useGomoku((state) => state.undo);
  const newGame = useGomoku((state) => state.newGame);
  const begin = useGomoku((state) => state.begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };
  const last = moves.at(-1);

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.gomoku.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.gomoku.draw }
      : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.gomoku}
        turn={fill(t.common.turn, { name: names[turn] })}
        tone={turn === "dark" ? "primary" : "secondary"}
        detail={
          last
            ? fill(t.gomoku.stone, {
                name: names[last.player],
                point: pointName(last.row, last.col),
              })
            : undefined
        }
        busy={pendingStart}
        canUndo={moves.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.gomoku.rules}
        win={pendingStart ? null : win}
      >
        <GomokuBoard key={gameId} />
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
