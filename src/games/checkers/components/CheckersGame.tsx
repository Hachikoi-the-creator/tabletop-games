import { useEffect } from "react";
import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { CHECKERS_SIDES, useCheckers } from "../store";
import { CheckersBoard } from "./CheckersBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type CheckersGameProps = {
  onMenu: () => void;
};

export function CheckersGame({ onMenu }: CheckersGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useCheckers((state) => state.turn);
  const { mySide } = useOnlineSeat(CHECKERS_SIDES);
  const chainPieceId = useCheckers((state) => state.chainPieceId);
  const winner = useCheckers((state) => state.winner);
  const draw = useCheckers((state) => state.draw);
  const noProgress = useCheckers((state) => state.noProgress);
  const log = useCheckers((state) => state.log);
  const past = useCheckers((state) => state.past);
  const locked = useCheckers((state) => state.locked);
  const undo = useCheckers((state) => state.undo);
  const newGame = useCheckers((state) => state.newGame);
  const unlock = useCheckers((state) => state.unlock);
  const toggleFlip = useCheckers((state) => state.toggleFlip);
  const gameId = useCheckers((state) => state.gameId);
  const pendingStart = useCheckers((state) => state.pendingStart);
  const begin = useCheckers((state) => state.begin);
  const names = { dark: players.dark, light: players.light };

  useEffect(() => {
    if (!locked) return;
    const timer = window.setTimeout(() => unlock(), 1200);
    return () => window.clearTimeout(timer);
  }, [locked, log.length, unlock]);

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.checkers.win, { name: names[winner] }),
      }
    : draw
      ? {
          title: t.common.drawTitle,
          body:
            noProgress >= 80
              ? t.checkers.drawProgress
              : t.checkers.drawRepetition,
        }
      : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.checkers}
        turn={
          chainPieceId
            ? t.checkers.chain
            : fill(t.common.turn, { name: names[turn] })
        }
        tone={turn === "dark" ? "primary" : "secondary"}
        busy={locked || pendingStart}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        onFlip={toggleFlip}
        rules={t.checkers.rules}
        win={pendingStart ? null : win}
      >
        <CheckersBoard key={gameId} />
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
