import { Target } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { Button } from "@/components/ui/Button";
import { STARTS } from "../logic/engine";
import { DARTS_SIDES, useDarts } from "../store";
import { DartsBoard } from "./DartsBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type DartsGameProps = {
  onMenu: () => void;
};

export function DartsGame({ onMenu }: DartsGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useDarts((state) => state.turn);
  const { mySide } = useOnlineSeat(DARTS_SIDES);
  const winner = useDarts((state) => state.winner);
  const scores = useDarts((state) => state.scores);
  const start = useDarts((state) => state.start);
  const past = useDarts((state) => state.past);
  const flying = useDarts((state) => state.flying);
  const turnOver = useDarts((state) => state.turnOver);
  const gameId = useDarts((state) => state.gameId);
  const pendingStart = useDarts((state) => state.pendingStart);
  const nextStart = useDarts((state) => state.nextStart);
  const undo = useDarts((state) => state.undo);
  const newGame = useDarts((state) => state.newGame);
  const begin = useDarts((state) => state.begin);
  const setStart = useDarts((state) => state.setStart);
  const names = { dark: players.dark, light: players.light };

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.darts.win, { name: names[winner], n: start }),
      }
    : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.darts}
        turn={fill(t.common.turn, { name: names[turn] })}
        tone={turn === "dark" ? "primary" : "secondary"}
        detail={`${fill(t.darts.score, { name: names.dark, n: scores.dark })} · ${fill(t.darts.score, { name: names.light, n: scores.light })}`}
        busy={pendingStart || flying || (turnOver && !winner)}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.darts.rules}
        win={pendingStart ? null : win}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground flex items-center gap-1 text-sm">
              <Target className="size-4" aria-hidden />
              {t.darts.start}
            </span>
            {STARTS.map((option) => (
              <Button
                key={option}
                variant={nextStart === option ? "primary" : "ghost"}
                aria-pressed={nextStart === option}
                onClick={() => setStart(option)}
              >
                {option}
              </Button>
            ))}
          </div>
        }
      >
        <DartsBoard key={gameId} />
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
