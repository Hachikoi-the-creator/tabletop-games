import {
  ChessBishop,
  ChessKing,
  ChessKnight,
  ChessPawn,
  ChessQueen,
  ChessRook,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { PieceType, Player } from "../logic/engine";

const ICONS: Record<PieceType, LucideIcon> = {
  king: ChessKing,
  queen: ChessQueen,
  rook: ChessRook,
  bishop: ChessBishop,
  knight: ChessKnight,
  pawn: ChessPawn,
};

const PIECE_TONES: Record<Player, string> = {
  dark: "text-primary",
  light: "text-secondary",
};

/** A filled chess piece with a darker outline and a soft shadow so it stands up off the board. */
export function ChessPiece({
  type,
  player,
  className = "size-full",
}: {
  type: PieceType;
  player: Player;
  className?: string;
}) {
  const Icon = ICONS[type];
  return (
    <Icon
      className={`${PIECE_TONES[player]} drop-shadow-[0_3px_2px_color-mix(in_oklab,var(--shade)_45%,transparent)] ${className}`}
      fill="currentColor"
      style={{ stroke: "color-mix(in oklab, currentColor, var(--shade) 55%)" }}
      strokeWidth={1.6}
      aria-hidden
    />
  );
}
