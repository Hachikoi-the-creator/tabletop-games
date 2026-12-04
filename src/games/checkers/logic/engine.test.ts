import { describe, expect, it } from "vitest";
import {
  applyMove,
  createCheckers,
  getLegalMoves,
  positionKey,
  undoMove,
  type CheckersState,
  type Piece,
} from "./engine";

function piece(partial: Piece): Piece {
  return partial;
}

function withPieces(
  pieces: Piece[],
  turn: CheckersState["turn"] = "dark",
  noProgress = 0,
): CheckersState {
  const state: CheckersState = {
    ...createCheckers(),
    pieces,
    turn,
    chainPieceId: null,
    winner: null,
    draw: false,
    noProgress,
    repetitions: {},
    past: [],
    log: [],
  };
  state.repetitions = { [positionKey(state)]: 1 };
  return state;
}

describe("checkers", () => {
  it("starts with 12 men each and dark to move", () => {
    const state = createCheckers();
    expect(state.pieces.filter((item) => item.player === "dark")).toHaveLength(
      12,
    );
    expect(state.pieces.filter((item) => item.player === "light")).toHaveLength(
      12,
    );
    expect(state.turn).toBe("dark");
    expect(getLegalMoves(state)).toHaveLength(7);
    expect(getLegalMoves(state).every((move) => move.capturedId === null)).toBe(
      true,
    );
  });

  it("refuses an illegal move", () => {
    const state = createCheckers();
    const next = applyMove(state, {
      pieceId: "missing",
      fromRow: 0,
      fromCol: 0,
      toRow: 1,
      toCol: 1,
      capturedId: null,
    });
    expect(next).toBe(state);
  });

  it("does not let a man step backward", () => {
    const state = withPieces(
      [
        piece({ id: "light-0", player: "light", kind: "man", row: 4, col: 3 }),
        piece({ id: "dark-0", player: "dark", kind: "man", row: 0, col: 1 }),
      ],
      "light",
    );
    const moves = getLegalMoves(state);
    expect(moves).toHaveLength(2);
    expect(moves.every((move) => move.toRow === 3)).toBe(true);
  });

  it("does not let a man capture backward", () => {
    const state = withPieces(
      [
        piece({ id: "light-0", player: "light", kind: "man", row: 3, col: 2 }),
        piece({ id: "dark-0", player: "dark", kind: "man", row: 4, col: 3 }),
      ],
      "light",
    );
    const moves = getLegalMoves(state);
    expect(moves).toHaveLength(2);
    expect(moves.every((move) => move.capturedId === null)).toBe(true);
    expect(moves.every((move) => move.toRow === 2)).toBe(true);
  });

  it("forces a backward capture for a king", () => {
    const state = withPieces(
      [
        piece({ id: "light-0", player: "light", kind: "king", row: 3, col: 2 }),
        piece({ id: "dark-0", player: "dark", kind: "man", row: 4, col: 3 }),
      ],
      "light",
    );
    const moves = getLegalMoves(state);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({
      toRow: 5,
      toCol: 4,
      capturedId: "dark-0",
    });
    const next = applyMove(state, moves[0]!);
    expect(next.winner).toBe("light");
    expect(next.pieces).toHaveLength(1);
  });

  it("continues a multi-jump with the same piece", () => {
    const state = withPieces([
      piece({ id: "dark-0", player: "dark", kind: "man", row: 2, col: 1 }),
      piece({ id: "light-0", player: "light", kind: "man", row: 3, col: 2 }),
      piece({ id: "light-1", player: "light", kind: "man", row: 5, col: 4 }),
      piece({ id: "light-2", player: "light", kind: "man", row: 7, col: 6 }),
    ]);
    const first = getLegalMoves(state)[0]!;
    const afterFirst = applyMove(state, first);
    expect(afterFirst.turn).toBe("dark");
    expect(afterFirst.chainPieceId).toBe("dark-0");
    expect(
      afterFirst.pieces.find((item) => item.id === "light-0"),
    ).toBeUndefined();
    const secondMoves = getLegalMoves(afterFirst);
    expect(secondMoves).toHaveLength(1);
    expect(secondMoves[0]).toMatchObject({
      pieceId: "dark-0",
      toRow: 6,
      toCol: 5,
    });
    const refused = applyMove(afterFirst, {
      ...secondMoves[0]!,
      pieceId: "light-2",
    });
    expect(refused).toBe(afterFirst);
    const afterSecond = applyMove(afterFirst, secondMoves[0]!);
    expect(afterSecond.turn).toBe("light");
    expect(afterSecond.chainPieceId).toBeNull();
    expect(
      afterSecond.pieces.find((item) => item.id === "dark-0"),
    ).toMatchObject({ row: 6, col: 5 });
    expect(
      afterSecond.pieces.find((item) => item.id === "light-1"),
    ).toBeUndefined();
  });

  it("ends the turn when a capture crowns a king", () => {
    const state = withPieces([
      piece({ id: "dark-0", player: "dark", kind: "man", row: 5, col: 2 }),
      piece({ id: "light-0", player: "light", kind: "man", row: 6, col: 3 }),
      piece({ id: "light-1", player: "light", kind: "man", row: 6, col: 5 }),
    ]);
    const move = getLegalMoves(state)[0]!;
    const next = applyMove(state, move);
    expect(next.pieces.find((item) => item.id === "dark-0")).toMatchObject({
      row: 7,
      col: 4,
      kind: "king",
    });
    expect(next.turn).toBe("light");
    expect(next.chainPieceId).toBeNull();
    expect(next.pieces.find((item) => item.id === "light-1")).toBeDefined();
    expect(next.log.at(-1)?.promotion).toBe(true);
  });

  it("crowns a man that steps onto the back row", () => {
    const state = withPieces([
      piece({ id: "dark-0", player: "dark", kind: "man", row: 6, col: 1 }),
      piece({ id: "light-0", player: "light", kind: "man", row: 4, col: 5 }),
    ]);
    const move = getLegalMoves(state).find(
      (item) => item.toRow === 7 && item.toCol === 2,
    )!;
    const next = applyMove(state, move);
    expect(next.pieces.find((item) => item.id === "dark-0")?.kind).toBe("king");
    expect(next.turn).toBe("light");
  });

  it("lets a king step one square in any direction", () => {
    const state = withPieces(
      [
        piece({ id: "dark-0", player: "dark", kind: "king", row: 4, col: 3 }),
        piece({ id: "light-0", player: "light", kind: "man", row: 0, col: 1 }),
      ],
      "dark",
    );
    const landings = getLegalMoves(state).map(
      (move) => `${move.toRow},${move.toCol}`,
    );
    expect(landings.sort()).toEqual(["3,2", "3,4", "5,2", "5,4"]);
  });

  it("wins by leaving the other side with no move", () => {
    const state = withPieces([
      piece({ id: "light-0", player: "light", kind: "man", row: 1, col: 0 }),
      piece({ id: "dark-0", player: "dark", kind: "king", row: 1, col: 2 }),
    ]);
    const move = getLegalMoves(state).find(
      (item) =>
        item.pieceId === "dark-0" && item.toRow === 0 && item.toCol === 1,
    )!;
    const next = applyMove(state, move);
    expect(next.winner).toBe("dark");
  });

  it("draws when the same position happens three times", () => {
    let state = withPieces([
      piece({ id: "dark-0", player: "dark", kind: "king", row: 4, col: 1 }),
      piece({ id: "light-0", player: "light", kind: "king", row: 7, col: 0 }),
    ]);
    const cycle = [
      { pieceId: "dark-0", toRow: 3, toCol: 0 },
      { pieceId: "light-0", toRow: 6, toCol: 1 },
      { pieceId: "dark-0", toRow: 4, toCol: 1 },
      { pieceId: "light-0", toRow: 7, toCol: 0 },
    ];
    for (let time = 0; time < 2; time += 1) {
      for (const step of cycle) {
        const move = getLegalMoves(state).find(
          (item) =>
            item.pieceId === step.pieceId &&
            item.toRow === step.toRow &&
            item.toCol === step.toCol,
        );
        expect(
          move,
          `${step.pieceId} ${step.toRow},${step.toCol}`,
        ).toBeDefined();
        state = applyMove(state, move!);
      }
    }
    expect(state.draw).toBe(true);
    expect(state.winner).toBeNull();
    expect(state.noProgress).toBeLessThan(80);
  });

  it("draws after eighty quiet king moves and resets that count on a capture", () => {
    const quiet = withPieces(
      [
        piece({ id: "dark-0", player: "dark", kind: "king", row: 4, col: 1 }),
        piece({ id: "light-0", player: "light", kind: "king", row: 7, col: 0 }),
      ],
      "dark",
      79,
    );
    const quietMove = getLegalMoves(quiet)[0]!;
    expect(applyMove(quiet, quietMove).draw).toBe(true);

    const capture = withPieces(
      [
        piece({ id: "dark-0", player: "dark", kind: "king", row: 4, col: 1 }),
        piece({ id: "light-0", player: "light", kind: "man", row: 3, col: 2 }),
        piece({ id: "light-1", player: "light", kind: "man", row: 7, col: 6 }),
      ],
      "dark",
      79,
    );
    const captureMove = getLegalMoves(capture)[0]!;
    const next = applyMove(capture, captureMove);
    expect(next.draw).toBe(false);
    expect(next.noProgress).toBe(0);
    expect(next.winner).toBeNull();
  });

  it("lets either side open", () => {
    const light = createCheckers("light");
    expect(light.turn).toBe("light");
    expect(
      getLegalMoves(light).every((move) => move.pieceId.startsWith("light")),
    ).toBe(true);
  });

  it("undoes a move", () => {
    const state = createCheckers();
    const move = getLegalMoves(state)[0]!;
    const played = applyMove(state, move);
    const undone = undoMove(played);
    expect(undone.pieces).toEqual(state.pieces);
    expect(undone.turn).toBe("dark");
    expect(undone.log).toHaveLength(0);
    expect(undoMove(state)).toBe(state);
  });
});
