import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { MANCALA_SIDES, useMancala } from "../store";
import { MancalaBoard } from "./MancalaBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type MancalaGameProps = {
  onMenu: () => void;
};

export function MancalaGame({ onMenu }: MancalaGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useMancala((state) => state.turn);
  const { mySide } = useOnlineSeat(MANCALA_SIDES);
  const winner = useMancala((state) => state.winner);
  const last = useMancala((state) => state.last);
  const past = useMancala((state) => state.past);
  const locked = useMancala((state) => state.locked);
  const undo = useMancala((state) => state.undo);
  const newGame = useMancala((state) => state.newGame);
  const toggleFlip = useMancala((state) => state.toggleFlip);
  const gameId = useMancala((state) => state.gameId);
  const pendingStart = useMancala((state) => state.pendingStart);
  const begin = useMancala((state) => state.begin);
  const names: Record<Player, string> = {
    light: players.light,
    dark: players.dark,
  };
  const again = Boolean(last?.extra) && !winner;

  const win =
    winner === "draw"
      ? { title: t.common.drawTitle, body: t.mancala.draw }
      : winner
        ? {
            title: fill(t.common.winTitle, { name: names[winner] }),
            body: fill(t.mancala.win, { name: names[winner] }),
          }
        : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.mancala}
        turn={
          again
            ? fill(t.common.again, { name: names[turn] })
            : fill(t.common.turn, { name: names[turn] })
        }
        tone={turn === "dark" ? "primary" : "secondary"}
        busy={locked || pendingStart}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        onFlip={toggleFlip}
        rules={t.mancala.rules}
        win={pendingStart ? null : win}
      >
        <MancalaBoard key={gameId} />
      </GameShell>
      <FirstPlayerDialog
        open={pendingStart}
        choices={[
          { id: "light", label: players.light },
          { id: "dark", label: players.dark },
        ]}
        onChoose={(id) => begin(id === "dark" ? "dark" : "light")}
      />
    </>
  );
}
