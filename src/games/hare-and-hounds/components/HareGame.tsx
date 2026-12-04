import { useEffect } from "react";
import { Rabbit } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { Button } from "@/components/ui/Button";
import { type HareStart } from "../logic/engine";
import { HARE_SIDES, useHare } from "../store";
import { HareBoard } from "./HareBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type HareGameProps = {
  onMenu: () => void;
};

const starts: HareStart[] = ["right", "center", "random"];

export function HareGame({ onMenu }: HareGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useHare((state) => state.turn);
  const { mySide } = useOnlineSeat(HARE_SIDES);
  const winner = useHare((state) => state.winner);
  const reason = useHare((state) => state.reason);
  const streak = useHare((state) => state.sidewaysStreak);
  const log = useHare((state) => state.log);
  const past = useHare((state) => state.past);
  const locked = useHare((state) => state.locked);
  const start = useHare((state) => state.start);
  const gameId = useHare((state) => state.gameId);
  const undo = useHare((state) => state.undo);
  const newGame = useHare((state) => state.newGame);
  const unlock = useHare((state) => state.unlock);
  const setStart = useHare((state) => state.setStart);
  const pendingStart = useHare((state) => state.pendingStart);
  const begin = useHare((state) => state.begin);
  const names = { hounds: players.hounds, hare: players.hare };
  const startLabel = {
    right: t.hare.right,
    center: t.hare.center,
    random: t.hare.random,
  };
  const reasonText = {
    trapped: t.hare.trapped,
    escaped: t.hare.escaped,
    stalled: t.hare.stalled,
    stuck: t.hare.stuck,
  };

  useEffect(() => {
    if (!locked) return;
    const timer = window.setTimeout(() => unlock(), 1200);
    return () => window.clearTimeout(timer);
  }, [locked, log.length, unlock]);

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: reason ? reasonText[reason] : "",
      }
    : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.hare}
        turn={fill(t.common.turn, { name: names[turn] })}
        tone={turn === "hounds" ? "primary" : "accent"}
        detail={streak > 0 ? fill(t.hare.streak, { n: streak }) : undefined}
        busy={locked || pendingStart}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.hare.rules}
        win={pendingStart ? null : win}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground flex items-center gap-1 text-sm">
              <Rabbit className="size-4" aria-hidden />
              {t.hare.start}
            </span>
            {starts.map((option) => (
              <Button
                key={option}
                variant={start === option ? "primary" : "ghost"}
                onClick={() => setStart(option)}
              >
                {startLabel[option]}
              </Button>
            ))}
          </div>
        }
      >
        <HareBoard key={gameId} />
      </GameShell>
      <FirstPlayerDialog
        open={pendingStart}
        choices={[
          { id: "hounds", label: players.hounds },
          { id: "hare", label: players.hare },
        ]}
        onChoose={(id) => begin(id === "hare" ? "hare" : "hounds")}
      />
    </>
  );
}
