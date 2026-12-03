import { describe, expect, it } from "vitest";
import {
  COLS,
  createConnect,
  dropDisc,
  getLegalColumns,
  undoConnect,
  type ConnectState,
} from "./engine";

function play(state: ConnectState, columns: number[]) {
  return columns.reduce((current, col) => dropDisc(current, col), state);
}

describe("connect four", () => {
  it("starts with an empty board and the chosen side", () => {
    const state = createConnect();
    expect(state.board).toHaveLength(6);
    expect(state.board.every((row) => row.length === COLS)).toBe(true);
    expect(state.board.flat().every((cell) => cell === null)).toBe(true);
    expect(state.turn).toBe("dark");
    expect(getLegalColumns(state)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(createConnect("light").turn).toBe("light");
  });

  it("stacks discs on the lowest open space", () => {
    const once = dropDisc(createConnect(), 3);
    expect(once.board[5]?.[3]).toBe("dark");
    expect(once.turn).toBe("light");
    const twice = dropDisc(once, 3);
    expect(twice.board[4]?.[3]).toBe("light");
    expect(twice.board[5]?.[3]).toBe("dark");
    expect(twice.log.map((entry) => entry.column)).toEqual([4, 4]);
  });

  it("rejects a full column and a column off the board", () => {
    let state = createConnect();
    for (let i = 0; i < 6; i += 1) state = dropDisc(state, 0);
    expect(state.winner).toBeNull();
    expect(dropDisc(state, 0)).toBe(state);
    expect(dropDisc(state, -1)).toBe(state);
    expect(dropDisc(state, 7)).toBe(state);
    expect(getLegalColumns(state)).not.toContain(0);
  });

  it("wins with four in a column", () => {
    let state = createConnect();
    for (let i = 0; i < 3; i += 1) {
      state = dropDisc(state, 0);
      state = dropDisc(state, 1);
    }
    state = dropDisc(state, 0);
    expect(state.winner).toBe("dark");
    expect(state.line).toHaveLength(4);
    expect(getLegalColumns(state)).toEqual([]);
    expect(dropDisc(state, 2)).toBe(state);
  });

  it("wins with four across the bottom", () => {
    const state = play(createConnect(), [0, 0, 1, 1, 2, 2, 3]);
    expect(state.winner).toBe("dark");
    expect(state.board[5]?.slice(0, 4)).toEqual([
      "dark",
      "dark",
      "dark",
      "dark",
    ]);
  });

  it("wins on a rising diagonal", () => {
    const state = play(
      createConnect(),
      [2, 4, 3, 1, 0, 6, 5, 6, 0, 3, 6, 6, 1, 2, 1, 4, 2, 1, 2, 3, 6, 0, 3],
    );
    expect(state.winner).toBe("dark");
    expect(state.line).toEqual(
      expect.arrayContaining([
        { row: 5, col: 0 },
        { row: 4, col: 1 },
        { row: 3, col: 2 },
        { row: 2, col: 3 },
      ]),
    );
  });

  it("draws when the board fills without four in a row", () => {
    const state = play(
      createConnect(),
      [
        4, 0, 1, 1, 2, 4, 1, 6, 1, 3, 6, 6, 1, 0, 2, 0, 3, 5, 5, 5, 3, 4, 0, 1,
        6, 2, 6, 0, 3, 2, 5, 6, 0, 2, 2, 4, 5, 3, 3, 5, 4, 4,
      ],
    );
    expect(state.winner).toBeNull();
    expect(state.draw).toBe(true);
    expect(getLegalColumns(state)).toEqual([]);
    expect(dropDisc(state, 0)).toBe(state);
  });

  it("undoes a drop", () => {
    const state = createConnect();
    const played = dropDisc(state, 2);
    const undone = undoConnect(played);
    expect(undone.board).toEqual(state.board);
    expect(undone.turn).toBe("dark");
    expect(undone.log).toHaveLength(0);
    expect(undoConnect(state)).toBe(state);
  });
});
