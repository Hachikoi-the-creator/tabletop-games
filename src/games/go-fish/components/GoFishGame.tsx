import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { FISH_SIDES, useGoFish } from "../store";
import { GoFishBoard } from "./GoFishBoard";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type GoFishGameProps = {
  onMenu: () => void;
};

export function GoFishGame({ onMenu }: GoFishGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useGoFish((state) => state.turn);
  const { mySide } = useOnlineSeat(FISH_SIDES);
  const winner = useGoFish((state) => state.winner);
  const draw = useGoFish((state) => state.draw);
  const books = useGoFish((state) => state.books);
  const last = useGoFish((state) => state.last);
  const gameId = useGoFish((state) => state.gameId);
  const pendingStart = useGoFish((state) => state.pendingStart);
  const newGame = useGoFish((state) => state.newGame);
  const begin = useGoFish((state) => state.begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };
  const again = last?.player === turn && !winner && !draw;

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.fish.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.fish.draw }
      : null;

  return (
    <>
      <GameShell
        online={
          mySide ? { you: names[mySide], mine: turn === mySide } : undefined
        }
        title={t.lobby.fish}
        turn={
          again
            ? fill(t.common.again, { name: names[turn] })
            : fill(t.common.turn, { name: names[turn] })
        }
        tone={turn === "dark" ? "primary" : "secondary"}
        detail={`${fill(t.fish.books, { name: names.dark, n: books.dark.length })} · ${fill(t.fish.books, { name: names.light, n: books.light.length })}`}
        busy={pendingStart}
        canUndo={false}
        onUndo={() => undefined}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.fish.rules}
        win={pendingStart ? null : win}
      >
        <GoFishBoard key={gameId} mySide={mySide} />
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
