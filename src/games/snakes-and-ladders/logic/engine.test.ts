import { describe, expect, it } from "vitest";
import {
  GOAL,
  createSnakes,
  moveToken,
  rollFrom,
  squareAt,
  squareCell,
  undoSnakes,
  walk,
  type SnakesState,
} from "./engine";

function at(state: SnakesState, dark: number, light = 0): SnakesState {
  return { ...state, positions: { dark, light } };
}

describe("snakes and ladders", () => {
  it("starts both tokens off the board", () => {
    const state = createSnakes("light");
    expect(state.positions).toEqual({ dark: 0, light: 0 });
    expect(state.turn).toBe("light");
  });

  it("walks the roll and passes the turn", () => {
    const state = moveToken(createSnakes(), 3);
    expect(state.positions.dark).toBe(3);
    expect(state.last).toMatchObject({ from: 0, path: [1, 2, 3], via: null, to: 3 });
    expect(state.turn).toBe("light");
  });

  it("climbs ladders and slides down snakes", () => {
    const climbed = moveToken(at(createSnakes(), 24), 4);
    expect(climbed.last?.via).toBe("ladder");
    expect(climbed.positions.dark).toBe(84);
    const slid = moveToken(at(createSnakes(), 44), 3);
    expect(slid.last?.via).toBe("snake");
    expect(slid.positions.dark).toBe(26);
  });

  it("rolls again after a six", () => {
    const state = moveToken(createSnakes(), 6);
    expect(state.again).toBe(true);
    expect(state.turn).toBe("dark");
    expect(moveToken(state, 2).turn).toBe("light");
  });

  it("bounces back from 100 when the roll overshoots", () => {
    expect(walk(97, 5)).toEqual([98, 99, 100, 99, 98]);
    const state = moveToken(at(createSnakes(), 97), 5);
    expect(state.last?.via).toBe("snake");
    expect(state.positions.dark).toBe(78);
  });

  it("wins on exactly 100, even after a six", () => {
    const state = moveToken(at(createSnakes(), 94), 6);
    expect(state.winner).toBe("dark");
    expect(state.again).toBe(false);
    expect(moveToken(state, 1)).toBe(state);
  });

  it("reaches 100 by the top ladder", () => {
    const state = moveToken(at(createSnakes(), 77), 3);
    expect(state.positions.dark).toBe(GOAL);
    expect(state.winner).toBe("dark");
  });

  it("ignores rolls that are not die faces", () => {
    const state = createSnakes();
    expect(moveToken(state, 0)).toBe(state);
    expect(moveToken(state, 7)).toBe(state);
    expect(moveToken(state, 2.5)).toBe(state);
  });

  it("turns random numbers into fair die faces", () => {
    expect(rollFrom(0)).toBe(1);
    expect(rollFrom(0.5)).toBe(4);
    expect(rollFrom(0.9999)).toBe(6);
    expect(rollFrom(1)).toBe(6);
  });

  it("lays squares out back and forth from the bottom left", () => {
    expect(squareCell(1)).toEqual({ row: 9, col: 0 });
    expect(squareCell(10)).toEqual({ row: 9, col: 9 });
    expect(squareCell(11)).toEqual({ row: 8, col: 9 });
    expect(squareCell(100)).toEqual({ row: 0, col: 0 });
    for (let square = 1; square <= GOAL; square += 1) {
      const { row, col } = squareCell(square);
      expect(squareAt(row, col)).toBe(square);
    }
  });

  it("undoes a move", () => {
    const start = createSnakes();
    const moved = moveToken(start, 4);
    const undone = undoSnakes(moved);
    expect(undone.positions).toEqual(start.positions);
    expect(undone.turn).toBe("dark");
    expect(undone.past).toHaveLength(0);
    expect(undoSnakes(start)).toBe(start);
  });
});
