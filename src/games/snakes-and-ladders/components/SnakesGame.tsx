import { Dices } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { Button } from "@/components/ui/Button";
import { RollingDie } from "@/components/game/RollingDie";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { DIE_BOUNCES, SNAKES_SIDES, useSnakes } from "../store";
import { SnakesBoard } from "./SnakesBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type SnakesGameProps = {
  onMenu: () => void;
};

export function SnakesGame({ onMenu }: SnakesGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useSnakes((state) => state.turn);
  const { mySide } = useOnlineSeat(SNAKES_SIDES);
  const winner = useSnakes((state) => state.winner);
  const last = useSnakes((state) => state.last);
  const again = useSnakes((state) => state.again);
  const positions = useSnakes((state) => state.positions);
  const past = useSnakes((state) => state.past);
  const locked = useSnakes((state) => state.locked);
  const rollId = useSnakes((state) => state.rollId);
  const tumble = useSnakes((state) => state.tumble);
  const gameId = useSnakes((state) => state.gameId);
  const pendingStart = useSnakes((state) => state.pendingStart);
  const roll = useSnakes((state) => state.roll);
  const undo = useSnakes((state) => state.undo);
  const newGame = useSnakes((state) => state.newGame);
  const begin = useSnakes((state) => state.begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };

  const story = last
    ? [
        fill(t.snakes.rolled, { name: names[last.player], n: last.roll }),
        last.via === "ladder"
          ? fill(t.snakes.ladder, { n: last.to })
          : last.via === "snake"
            ? fill(t.snakes.snake, { n: last.to })
            : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : undefined;

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.snakes.win, { name: names[winner] }),
      }
    : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.snakes}
        turn={
          again && !locked
            ? fill(t.snakes.again, { name: names[turn] })
            : fill(t.common.turn, { name: names[turn] })
        }
        tone={turn === "dark" ? "primary" : "secondary"}
        detail={locked ? undefined : story}
        busy={pendingStart}
        canUndo={past.length > 0 && !pendingStart && !locked}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.snakes.rules}
        win={pendingStart || locked ? null : win}
      >
        <div className="flex flex-col items-center gap-4 lg:flex-row lg:items-start">
          <SnakesBoard key={gameId} />
          <div className="bg-card surface-raised flex w-full max-w-xs flex-row items-center justify-around gap-4 rounded-3xl p-4 lg:w-56 lg:flex-col">
            <RollingDie
              value={last?.roll ?? 1}
              rollId={rollId}
              seconds={tumble}
              bounces={DIE_BOUNCES}
              className="size-16 sm:size-20"
              label={String(last?.roll ?? 1)}
            />
            <Button
              className="px-6 py-3 text-base"
              disabled={locked || Boolean(winner)}
              onClick={roll}
            >
              <Dices className="size-5" aria-hidden />
              {t.snakes.roll}
            </Button>
            <ul className="flex flex-col gap-1 text-sm">
              {(["dark", "light"] as const).map((player) => (
                <li key={player} className="flex items-center gap-2">
                  <span
                    className={`piece-3d size-3 rounded-full ${player === "dark" ? "text-primary" : "text-secondary"}`}
                  />
                  {fill(t.snakes.position, { name: names[player], n: positions[player] })}
                </li>
              ))}
            </ul>
          </div>
        </div>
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
