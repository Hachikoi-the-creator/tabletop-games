import { useState } from "react";
import { Circle } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { Modal } from "@/components/ui/Modal";
import {
  PROMOTIONS,
  inCheck,
  legalMovesFrom,
  pieceAt,
  sameSquare,
  squareName,
  type ChessMove,
  type Player,
  type Square,
} from "../logic/engine";
import { trackPieces } from "../logic/identity";
import { useChess } from "../store";
import { ChessPiece } from "./ChessPiece";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type ChessBoardProps = {
  /** Draws the board from the dark side, with Berry's pieces at the bottom. */
  flipped: boolean;
};

export function ChessBoard({ flipped }: ChessBoardProps) {
  const state = useChess();
  const { board, turn, moves, play } = state;
  const t = useMessages();
  const players = usePlayerNames();
  const [picked, setPicked] = useState<{ square: Square; moves: number } | null>(null);
  const [promotion, setPromotion] = useState<ChessMove | null>(null);
  const names: Record<Player, string> = { dark: players.dark, light: players.light };
  const selected = picked && picked.moves === moves.length ? picked.square : null;
  const targets = selected ? legalMovesFrom(state, selected) : [];
  const last = moves.at(-1)?.move;
  const ids = trackPieces(moves);
  const checked = state.check ? turn : null;
  const view = (index: number) => (flipped ? 7 - index : index);

  const choose = (square: Square) => {
    const target = targets.find((move) => sameSquare(move.to, square));
    if (target && selected) {
      if (target.promotion) {
        setPromotion({ from: selected, to: square });
        return;
      }
      play({ from: selected, to: square });
      setPicked(null);
      return;
    }
    const piece = pieceAt(board, square);
    if (piece?.player === turn && legalMovesFrom(state, square).length > 0)
      setPicked({ square, moves: moves.length });
    else setPicked(null);
  };

  const pieces = board.flatMap((line, row) =>
    line.map((piece, col) => ({ piece, row, col, id: ids[row]?.[col] ?? `${row}-${col}` })),
  ).filter((entry) => entry.piece !== null);

  return (
    <div className="bg-secondary surface-raised mx-auto w-full max-w-[min(36rem,calc(100dvh_-_16rem))] rounded-[1.75rem] p-2 sm:p-3">
      <div className="relative">
        <div
          className="hole-3d grid grid-cols-8 overflow-hidden rounded-2xl text-[1.2rem]"
          role="grid"
          aria-label={t.chess.board}
        >
          {Array.from({ length: 8 }, (_, displayRow) => (
            <div key={displayRow} role="row" className="contents">
              {Array.from({ length: 8 }, (_, displayCol) => {
                const square = { row: view(displayRow), col: view(displayCol) };
                const name = squareName(square);
                const piece = pieceAt(board, square);
                const target = targets.find((move) => sameSquare(move.to, square));
                const dark = (square.row + square.col) % 2 === 1;
                const isSelected = selected ? sameSquare(selected, square) : false;
                const lastMove = last ? sameSquare(last.from, square) || sameSquare(last.to, square) : false;
                const threatened = piece?.type === "king" && piece.player === checked && inCheck(board, piece.player);
                const label = target
                  ? fill(piece ? t.chess.takeOn : t.chess.moveTo, { square: name })
                  : piece
                    ? fill(t.chess.piece, { name: names[piece.player], piece: t.chess.pieces[piece.type], square: name })
                    : fill(t.chess.empty, { square: name });
                return (
                  <button
                    key={name}
                    type="button"
                    role="gridcell"
                    aria-label={label}
                    aria-selected={isSelected || undefined}
                    onClick={() => choose(square)}
                    className={`focus-visible:ring-accent relative aspect-square focus-visible:z-10 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset ${dark ? "bg-muted bg-linear-to-br from-[color-mix(in_oklab,var(--shine)_6%,transparent)] to-[color-mix(in_oklab,var(--shade)_10%,transparent)]" : "bg-card"}`}
                  >
                    {lastMove ? <span className="bg-accent/35 absolute inset-0" /> : null}
                    {isSelected ? <span className="ring-accent absolute inset-0 ring-4 ring-inset" /> : null}
                    {threatened ? <span className="bg-primary/45 animate-pulse-target absolute inset-[6%] rounded-full blur-[2px]" /> : null}
                    {displayCol === 0 ? (
                      <span className="text-muted-foreground absolute top-[4%] left-[6%] text-[clamp(0.5rem,1.6vw,0.7rem)] leading-none">
                        {8 - square.row}
                      </span>
                    ) : null}
                    {displayRow === 7 ? (
                      <span className="text-muted-foreground absolute right-[6%] bottom-[3%] text-[clamp(0.5rem,1.6vw,0.7rem)] leading-none">
                        {"abcdefgh"[square.col]}
                      </span>
                    ) : null}
                    {target ? (
                      piece ? (
                        <span className="ring-accent absolute inset-[8%] rounded-full ring-4" />
                      ) : (
                        <Circle
                          className="text-accent animate-pulse-dot absolute top-1/2 left-1/2 size-[34%]"
                          fill="currentColor"
                          strokeWidth={0}
                          aria-hidden
                        />
                      )
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {pieces.map(({ piece, row, col, id }) =>
            piece ? (
              <span
                key={id}
                className="absolute top-0 left-0 size-[12.5%] p-[9%] transition-transform duration-300 ease-[cubic-bezier(0.3,0.8,0.3,1)]"
                style={{ transform: `translate(${view(col) * 100}%, ${view(row) * 100}%)` }}
              >
                <span className="block size-full p-[9%]">
                  <ChessPiece type={piece.type} player={piece.player} />
                </span>
              </span>
            ) : null,
          )}
        </div>
      </div>
      <Modal open={promotion !== null} title={t.chess.promote} onClose={() => setPromotion(null)}>
        <div className="flex flex-wrap gap-3">
          {PROMOTIONS.map((type) => (
            <button
              key={type}
              type="button"
              aria-label={t.chess.pieces[type]}
              className="bg-card tile-3d focus-visible:ring-accent size-16 rounded-2xl p-2 focus-visible:ring-2 focus-visible:outline-none"
              onClick={() => {
                if (promotion) play({ ...promotion, promotion: type });
                setPromotion(null);
                setPicked(null);
              }}
            >
              <ChessPiece type={type} player={turn} />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
