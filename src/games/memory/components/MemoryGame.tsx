import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { MEMORY_SIDES, useMemory } from "../store";
import { MemoryBoard } from "./MemoryBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type MemoryGameProps = {
  onMenu: () => void;
};

export function MemoryGame({ onMenu }: MemoryGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useMemory((state) => state.turn);
  const { mySide } = useOnlineSeat(MEMORY_SIDES);
  const winner = useMemory((state) => state.winner);
  const draw = useMemory((state) => state.draw);
  const scores = useMemory((state) => state.scores);
  const last = useMemory((state) => state.last);
  const past = useMemory((state) => state.past);
  const gameId = useMemory((state) => state.gameId);
  const pendingStart = useMemory((state) => state.pendingStart);
  const pending = useMemory((state) => state.pending);
  const undo = useMemory((state) => state.undo);
  const newGame = useMemory((state) => state.newGame);
  const begin = useMemory((state) => state.begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };
  const again =
    (pending === "match" || Boolean(last?.matched)) && !winner && !draw;

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.memory.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.memory.draw }
      : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.memory}
        turn={
          again
            ? fill(t.common.again, { name: names[turn] })
            : fill(t.common.turn, { name: names[turn] })
        }
        tone={turn === "dark" ? "primary" : "secondary"}
        detail={`${fill(t.memory.score, { name: names.dark, n: scores.dark })} · ${fill(t.memory.score, { name: names.light, n: scores.light })}`}
        busy={pendingStart || pending !== null}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.memory.rules}
        win={pendingStart ? null : win}
      >
        <MemoryBoard key={gameId} />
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
