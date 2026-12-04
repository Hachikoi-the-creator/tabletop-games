import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { DOTS_SIDES, useDots } from "../store";
import { DotsBoard } from "./DotsBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type DotsGameProps = {
  onMenu: () => void;
};

export function DotsGame({ onMenu }: DotsGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useDots((state) => state.turn);
  const { mySide } = useOnlineSeat(DOTS_SIDES);
  const winner = useDots((state) => state.winner);
  const draw = useDots((state) => state.draw);
  const scores = useDots((state) => state.scores);
  const last = useDots((state) => state.last);
  const past = useDots((state) => state.past);
  const gameId = useDots((state) => state.gameId);
  const pendingStart = useDots((state) => state.pendingStart);
  const undo = useDots((state) => state.undo);
  const newGame = useDots((state) => state.newGame);
  const begin = useDots((state) => state.begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };
  const again = Boolean(last && last.claimed.length > 0) && !winner && !draw;

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.dots.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.dots.draw }
      : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.dots}
        turn={
          again
            ? fill(t.common.again, { name: names[turn] })
            : fill(t.common.turn, { name: names[turn] })
        }
        tone={turn === "dark" ? "primary" : "secondary"}
        detail={`${fill(t.dots.score, { name: names.dark, n: scores.dark })} · ${fill(t.dots.score, { name: names.light, n: scores.light })}`}
        busy={pendingStart}
        canUndo={past.length > 0 && !pendingStart}
        onUndo={undo}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.dots.rules}
        win={pendingStart ? null : win}
      >
        <DotsBoard key={gameId} />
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
