import { fill, useMessages } from "@/i18n";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { useConnect } from "../store";
import { ConnectBoard } from "./ConnectBoard";

type ConnectGameProps = {
  onMenu: () => void;
};

export function ConnectGame({ onMenu }: ConnectGameProps) {
  const t = useMessages();
  const turn = useConnect((state) => state.turn);
  const winner = useConnect((state) => state.winner);
  const draw = useConnect((state) => state.draw);
  const log = useConnect((state) => state.log);
  const past = useConnect((state) => state.past);
  const gameId = useConnect((state) => state.gameId);
  const pendingStart = useConnect((state) => state.pendingStart);
  const undo = useConnect((state) => state.undo);
  const newGame = useConnect((state) => state.newGame);
  const begin = useConnect((state) => state.begin);
  const names: Record<Player, string> = {
    dark: t.players.berry,
    light: t.players.pebble,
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
        title={t.lobby.connect}
        turn={fill(t.common.turn, { name: names[turn] })}
        tone={turn === "dark" ? "primary" : "accent"}
        busy={pendingStart}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.connect.rules}
        log={log.map(
          (entry) =>
            `${names[entry.player]} ${fill(t.connect.column, { n: entry.column })}`,
        )}
        win={pendingStart ? null : win}
      >
        <ConnectBoard key={gameId} />
      </GameShell>
      <FirstPlayerDialog
        open={pendingStart}
        choices={[
          { id: "dark", label: t.players.berry },
          { id: "light", label: t.players.pebble },
        ]}
        onChoose={(id) => begin(id === "light" ? "light" : "dark")}
      />
    </>
  );
}
