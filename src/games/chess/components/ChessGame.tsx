import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { GameShell } from "@/components/game/GameShell";
import { capturedBy, type Player } from "../logic/engine";
import { CHESS_SIDES, useChess } from "../store";
import { ChessBoard } from "./ChessBoard";
import { ChessPiece } from "./ChessPiece";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type ChessGameProps = {
  onMenu: () => void;
};

export function ChessGame({ onMenu }: ChessGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const state = useChess();
  const { turn, winner, draw, check, moves, gameId, flipped, undo, newGame, toggleFlip } = state;
  const { mySide } = useOnlineSeat(CHESS_SIDES);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };
  const taken = capturedBy(state);
  const fromDark = mySide ? mySide === "dark" : flipped;

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.chess.win, { name: names[winner] }),
      }
    : draw
      ? { title: t.common.drawTitle, body: t.chess[draw] }
      : null;

  const pairs = Array.from({ length: Math.ceil(moves.length / 2) }, (_, index) => ({
    n: index + 1,
    light: moves[index * 2]?.san ?? "",
    dark: moves[index * 2 + 1]?.san ?? "",
  }));

  return (
    <GameShell
      online={mySide ? { you: names[mySide], mine: turn === mySide } : undefined}
      title={t.lobby.chess}
      turn={fill(t.common.turn, { name: names[turn] })}
      tone={turn === "dark" ? "primary" : "secondary"}
      detail={check && !winner ? t.chess.check : undefined}
      busy={false}
      canUndo={moves.length > 0}
      onUndo={undo}
      onNewGame={newGame}
      onMenu={onMenu}
      onFlip={mySide ? undefined : toggleFlip}
      rules={t.chess.rules}
      win={win}
    >
      <div className="flex flex-col items-center gap-4 lg:flex-row lg:items-start">
        <ChessBoard key={gameId} flipped={fromDark} />
        <aside className="bg-card surface-raised flex w-full max-w-xs flex-col gap-3 rounded-3xl p-4 lg:w-56">
          {(["dark", "light"] as const).map((player) => (
            <div key={player} className="flex min-h-7 flex-wrap items-center gap-0.5">
              <span className="font-display mr-1 text-sm">{names[player]}</span>
              {taken[player].map((type, index) => (
                <ChessPiece
                  key={index}
                  type={type}
                  player={player === "dark" ? "light" : "dark"}
                  className="size-5"
                />
              ))}
            </div>
          ))}
          <h2 className="font-display text-muted-foreground text-sm">{t.chess.moves}</h2>
          <ol className="max-h-56 overflow-y-auto text-sm tabular-nums">
            {pairs.map((pair) => (
              <li key={pair.n} className="grid grid-cols-[2rem_1fr_1fr] gap-1">
                <span className="text-muted-foreground">{pair.n}.</span>
                <span>{pair.light}</span>
                <span>{pair.dark}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </GameShell>
  );
}
