import { fill, useMessages } from "@/i18n";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { pitLabel, type Player } from "../logic/engine";
import { useMancala } from "../store";
import { MancalaBoard } from "./MancalaBoard";

type MancalaGameProps = {
  onMenu: () => void;
};

export function MancalaGame({ onMenu }: MancalaGameProps) {
  const t = useMessages();
  const turn = useMancala((state) => state.turn);
  const winner = useMancala((state) => state.winner);
  const last = useMancala((state) => state.last);
  const log = useMancala((state) => state.log);
  const past = useMancala((state) => state.past);
  const locked = useMancala((state) => state.locked);
  const undo = useMancala((state) => state.undo);
  const newGame = useMancala((state) => state.newGame);
  const toggleFlip = useMancala((state) => state.toggleFlip);
  const gameId = useMancala((state) => state.gameId);
  const pendingStart = useMancala((state) => state.pendingStart);
  const begin = useMancala((state) => state.begin);
  const names: Record<Player, string> = {
    light: t.players.pebble,
    dark: t.players.berry,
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
        log={log.map((entry) =>
          fill(t.mancala.sowed, {
            name: names[entry.player],
            n: pitLabel(entry.pit),
          }),
        )}
        win={pendingStart ? null : win}
      >
        <MancalaBoard key={gameId} />
      </GameShell>
      <FirstPlayerDialog
        open={pendingStart}
        choices={[
          { id: "light", label: t.players.pebble },
          { id: "dark", label: t.players.berry },
        ]}
        onChoose={(id) => begin(id === "dark" ? "dark" : "light")}
      />
    </>
  );
}
