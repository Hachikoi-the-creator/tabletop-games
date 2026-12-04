import { describe, expect, it } from "vitest";
import {
  SIZE,
  createGomoku,
  placeStone,
  pointName,
  undoGomoku,
  type GomokuState,
} from "./engine";

function play(state: GomokuState, points: [number, number][]) {
  return points.reduce((current, [row, col]) => placeStone(current, row, col), state);
}

describe("gomoku", () => {
  it("starts empty with the chosen side", () => {
    const state = createGomoku("light");
    expect(state.board).toHaveLength(SIZE);
    expect(state.board.flat().every((cell) => cell === null)).toBe(true);
    expect(state.turn).toBe("light");
  });

  it("places stones and alternates turns", () => {
    const once = placeStone(createGomoku(), 7, 7);
    expect(once.board[7]?.[7]).toBe("dark");
    expect(once.turn).toBe("light");
    expect(once.moves).toEqual([{ row: 7, col: 7, player: "dark" }]);
  });

  it("rejects taken points and points off the board", () => {
    const state = placeStone(createGomoku(), 7, 7);
    expect(placeStone(state, 7, 7)).toBe(state);
    expect(placeStone(state, -1, 0)).toBe(state);
    expect(placeStone(state, 0, SIZE)).toBe(state);
  });

  it("wins with five across", () => {
    const state = play(createGomoku(), [
      [7, 3], [0, 0], [7, 4], [0, 1], [7, 5], [0, 2], [7, 6], [0, 3], [7, 7],
    ]);
    expect(state.winner).toBe("dark");
    expect(state.line).toHaveLength(5);
    expect(state.turn).toBe("dark");
    expect(placeStone(state, 10, 10)).toBe(state);
  });

  it("wins on a diagonal, and when filling the middle of a gap", () => {
    const state = play(createGomoku(), [
      [2, 2], [0, 9], [3, 3], [0, 10], [5, 5], [0, 11], [6, 6], [0, 13], [4, 4],
    ]);
    expect(state.winner).toBe("dark");
    expect(state.line).toEqual([
      { row: 2, col: 2 },
      { row: 3, col: 3 },
      { row: 4, col: 4 },
      { row: 5, col: 5 },
      { row: 6, col: 6 },
    ]);
  });

  it("counts six in a row as a win", () => {
    const state = play(createGomoku(), [
      [9, 0], [0, 0], [9, 1], [0, 2], [9, 2], [0, 4], [9, 4], [0, 6], [9, 5], [0, 8], [9, 3],
    ]);
    expect(state.winner).toBe("dark");
    expect(state.line).toHaveLength(6);
  });

  it("does not win with four", () => {
    const state = play(createGomoku(), [
      [1, 1], [5, 0], [1, 2], [5, 2], [1, 3], [5, 4], [1, 4],
    ]);
    expect(state.winner).toBeNull();
  });

  it("draws when the board fills up", () => {
    let state = createGomoku();
    const cells: [number, number][] = [];
    for (let row = 0; row < SIZE; row += 1)
      for (let col = 0; col < SIZE; col += 1) cells.push([row, col]);
    state = {
      ...state,
      board: state.board.map((line, row) =>
        line.map((_, col) =>
          row === SIZE - 1 && col === SIZE - 1
            ? null
            : (row + Math.floor(col / 2)) % 2 === 0
              ? "dark"
              : "light",
        ),
      ),
      moves: cells.slice(0, -1).map(([row, col]) => ({ row, col, player: "dark" })),
    };
    const full = placeStone(state, SIZE - 1, SIZE - 1);
    expect(full.winner).toBeNull();
    expect(full.draw).toBe(true);
  });

  it("undoes the last stone, including a winning one", () => {
    const won = play(createGomoku(), [
      [7, 3], [0, 0], [7, 4], [0, 1], [7, 5], [0, 2], [7, 6], [0, 3], [7, 7],
    ]);
    const undone = undoGomoku(won);
    expect(undone.winner).toBeNull();
    expect(undone.board[7]?.[7]).toBeNull();
    expect(undone.turn).toBe("dark");
    expect(undone.moves).toHaveLength(8);
    const fresh = createGomoku();
    expect(undoGomoku(fresh)).toBe(fresh);
  });

  it("names points like a Go board", () => {
    expect(pointName(SIZE - 1, 0)).toBe("A1");
    expect(pointName(0, 8)).toBe("J15");
    expect(pointName(7, 7)).toBe("H8");
  });
});
