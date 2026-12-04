import { describe, expect, it } from "vitest";
import {
  capturedBy,
  createChess,
  legalMoves,
  legalMovesFrom,
  pieceAt,
  playMove,
  replayChess,
  undoChess,
  type Board,
  type ChessMove,
  type ChessState,
  type Piece,
  type Square,
} from "./engine";

function sq(name: string): Square {
  return { row: 8 - Number(name[1]), col: "abcdefgh".indexOf(name[0] ?? "a") };
}

function mv(text: string): ChessMove {
  const [from = "", to = "", promotion] = text.split(/[-=]/);
  return {
    from: sq(from),
    to: sq(to),
    ...(promotion ? { promotion: promotion as ChessMove["promotion"] } : {}),
  };
}

function line(...moves: string[]) {
  return moves.reduce((state, text) => {
    const next = playMove(state, mv(text));
    if (next === state) throw new Error(`Illegal in test: ${text}`);
    return next;
  }, createChess());
}

function custom(pieces: Record<string, Piece>, turn: ChessState["turn"] = "light"): ChessState {
  const board: Board = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
  for (const [name, piece] of Object.entries(pieces)) {
    const { row, col } = sq(name);
    const target = board[row];
    if (target) target[col] = piece;
  }
  return {
    ...createChess(),
    board,
    turn,
    castling: { light: { king: false, queen: false }, dark: { king: false, queen: false } },
    seen: {},
  };
}

const L = (type: Piece["type"]): Piece => ({ player: "light", type });
const D = (type: Piece["type"]): Piece => ({ player: "dark", type });

describe("chess", () => {
  it("starts with twenty moves for the light side", () => {
    const state = createChess();
    expect(state.turn).toBe("light");
    expect(legalMoves(state)).toHaveLength(20);
    expect(pieceAt(state.board, sq("e1"))).toEqual(L("king"));
    expect(pieceAt(state.board, sq("d8"))).toEqual(D("queen"));
  });

  it("only lets the side to move play legal moves", () => {
    const state = createChess();
    expect(playMove(state, mv("e7-e5"))).toBe(state);
    expect(playMove(state, mv("e2-e5"))).toBe(state);
    expect(playMove(state, mv("b1-b3"))).toBe(state);
    const next = playMove(state, mv("g1-f3"));
    expect(next.turn).toBe("dark");
    expect(next.moves[0]?.san).toBe("Nf3");
  });

  it("finds the fool's mate", () => {
    const state = line("f2-f3", "e7-e5", "g2-g4", "d8-h4");
    expect(state.winner).toBe("dark");
    expect(state.check).toBe(true);
    expect(state.moves.at(-1)?.san).toBe("Qh4#");
    expect(legalMoves(state)).toEqual([]);
  });

  it("will not let a king walk into check or leave it in check", () => {
    const state = custom({ e1: L("king"), e8: D("king"), d8: D("rook") });
    const targets = legalMovesFrom(state, sq("e1")).map((move) => move.to);
    expect(targets).not.toContainEqual(sq("d1"));
    expect(targets).not.toContainEqual(sq("d2"));
    expect(targets).toContainEqual(sq("f2"));
  });

  it("keeps a pinned piece in place", () => {
    const state = custom({ e1: L("king"), e2: L("knight"), e8: D("rook"), a8: D("king") });
    expect(legalMovesFrom(state, sq("e2"))).toEqual([]);
  });

  it("castles both ways and loses the right after the king moves", () => {
    const ready = line("e2-e4", "e7-e5", "g1-f3", "b8-c6", "f1-c4", "g8-f6");
    const short = playMove(ready, mv("e1-g1"));
    expect(pieceAt(short.board, sq("g1"))?.type).toBe("king");
    expect(pieceAt(short.board, sq("f1"))?.type).toBe("rook");
    expect(short.moves.at(-1)?.san).toBe("O-O");
    const walked = line("e2-e4", "e7-e5", "g1-f3", "b8-c6", "f1-c4", "g8-f6", "e1-e2", "f8-e7", "e2-e1", "e8-g8");
    expect(legalMovesFrom(walked, sq("e1")).map((move) => move.to)).not.toContainEqual(sq("g1"));
    const long = line("d2-d4", "d7-d5", "b1-c3", "b8-c6", "c1-f4", "c8-f5", "d1-d2", "d8-d7", "e1-c1");
    expect(pieceAt(long.board, sq("d1"))?.type).toBe("rook");
    expect(long.moves.at(-1)?.san).toBe("O-O-O");
  });

  it("will not castle out of or through check", () => {
    const base = { e1: L("king"), h1: L("rook"), a8: D("king") };
    const through = { ...custom({ ...base, f8: D("rook") }), castling: { light: { king: true, queen: false }, dark: { king: false, queen: false } } };
    expect(legalMovesFrom(through, sq("e1")).map((move) => move.to)).not.toContainEqual(sq("g1"));
    const clear = { ...custom(base), castling: through.castling };
    expect(legalMovesFrom(clear, sq("e1")).map((move) => move.to)).toContainEqual(sq("g1"));
  });

  it("captures en passant only right after the double step", () => {
    const state = line("e2-e4", "a7-a6", "e4-e5", "d7-d5");
    const taken = playMove(state, mv("e5-d6"));
    expect(pieceAt(taken.board, sq("d5"))).toBeNull();
    expect(taken.moves.at(-1)).toMatchObject({ enPassant: true, captured: "pawn", san: "exd6" });
    const late = line("e2-e4", "a7-a6", "e4-e5", "d7-d5", "a2-a3", "a6-a5");
    expect(playMove(late, mv("e5-d6"))).toBe(late);
  });

  it("promotes to a queen or the chosen piece", () => {
    const state = custom({ a7: L("pawn"), e1: L("king"), h8: D("king") });
    expect(legalMovesFrom(state, sq("a7"))).toHaveLength(4);
    expect(pieceAt(playMove(state, mv("a7-a8")).board, sq("a8"))).toEqual(L("queen"));
    const knight = playMove(state, mv("a7-a8=knight"));
    expect(pieceAt(knight.board, sq("a8"))).toEqual(L("knight"));
    expect(knight.moves.at(-1)?.san).toBe("a8=N");
  });

  it("calls stalemate", () => {
    const state = custom({ a8: D("king"), b6: L("queen"), c1: L("king") });
    const next = playMove(state, mv("c1-c2"));
    expect(next.draw).toBe("stalemate");
    expect(next.winner).toBeNull();
  });

  it("draws with too little material", () => {
    const state = custom({ e1: L("king"), d2: L("knight"), e8: D("king"), d7: D("pawn") }, "light");
    const next = playMove(state, mv("d2-c4"));
    expect(next.draw).toBeNull();
    const bare = custom({ e1: L("king"), c3: L("bishop"), e8: D("king"), d4: D("queen") }, "light");
    expect(playMove(bare, mv("c3-d4")).draw).toBe("material");
  });

  it("draws on threefold repetition", () => {
    const state = line("g1-f3", "g8-f6", "f3-g1", "f6-g8", "g1-f3", "g8-f6", "f3-g1", "f6-g8");
    expect(state.draw).toBe("repetition");
  });

  it("draws after fifty moves each without a capture or pawn move", () => {
    const state = { ...custom({ a1: L("king"), h1: L("rook"), h8: D("king") }), halfmove: 99 };
    expect(playMove(state, mv("h1-h2")).draw).toBe("fifty");
  });

  it("names moves that two pieces could make", () => {
    const state = custom({ a1: L("rook"), h1: L("rook"), e3: L("king"), e8: D("king") });
    expect(playMove(state, mv("a1-d1")).moves.at(-1)?.san).toBe("Rad1");
  });

  it("undoes by replaying, and lists captures", () => {
    const state = line("e2-e4", "d7-d5", "e4-d5");
    expect(capturedBy(state)).toEqual({ light: ["pawn"], dark: [] });
    const undone = undoChess(state);
    expect(undone.moves).toHaveLength(2);
    expect(undone.turn).toBe("light");
    expect(pieceAt(undone.board, sq("d5"))).toEqual(D("pawn"));
    expect(replayChess([])).toEqual(createChess());
    const fresh = createChess();
    expect(undoChess(fresh)).toBe(fresh);
  });
});
