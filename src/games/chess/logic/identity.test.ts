import { describe, expect, it } from "vitest";
import { createChess, playMove, type ChessMove } from "./engine";
import { trackPieces } from "./identity";

const at = (name: string) => ({ row: 8 - Number(name[1]), col: "abcdefgh".indexOf(name[0] ?? "a") });

function play(...moves: string[]) {
  return moves.reduce((state, text) => {
    const [from = "", to = ""] = text.split("-");
    const move: ChessMove = { from: at(from), to: at(to) };
    return playMove(state, move);
  }, createChess());
}

describe("trackPieces", () => {
  it("names pieces by their starting squares", () => {
    const grid = trackPieces([]);
    expect(grid[7]?.[4]).toBe("e1");
    expect(grid[0]?.[3]).toBe("d8");
    expect(grid[4]?.[4]).toBeNull();
  });

  it("follows moves, captures, en passant, and castling", () => {
    const state = play("e2-e4", "a7-a6", "e4-e5", "d7-d5", "e5-d6", "a6-a5", "g1-f3", "a5-a4", "f1-e2", "a4-a3", "e1-g1");
    const grid = trackPieces(state.moves);
    expect(grid[2]?.[3]).toBe("e2");
    expect(grid[3]?.[3]).toBeNull();
    expect(grid[7]?.[6]).toBe("e1");
    expect(grid[7]?.[5]).toBe("h1");
    expect(grid[5]?.[0]).toBe("a7");
  });
});
