import { squareName, type MoveRecord } from "./engine";

/**
 * Follows each piece from its starting square through the game, so the board
 * can keep one element per piece and slide it instead of redrawing it.
 * Each piece is named by the square it started on, like "e2".
 */
export function trackPieces(moves: MoveRecord[]): (string | null)[][] {
  const grid = Array.from({ length: 8 }, (_, row) =>
    Array.from({ length: 8 }, (_, col) =>
      row < 2 || row > 5 ? squareName({ row, col }) : null,
    ),
  );
  for (const { move, enPassant, castle } of moves) {
    const from = grid[move.from.row];
    const to = grid[move.to.row];
    if (!from || !to) continue;
    const id = from[move.from.col] ?? null;
    from[move.from.col] = null;
    if (enPassant) from[move.to.col] = null;
    to[move.to.col] = id;
    if (castle) {
      const rookFrom = castle === "king" ? 7 : 0;
      const rookTo = castle === "king" ? 5 : 3;
      to[rookTo] = to[rookFrom] ?? null;
      to[rookFrom] = null;
    }
  }
  return grid;
}
