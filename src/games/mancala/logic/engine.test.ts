import { describe, expect, it } from "vitest";
import {
  applyMancala,
  createMancala,
  getLegalPits,
  undoMancala,
  type MancalaState,
} from "./engine";

function withPits(
  pits: number[],
  turn: MancalaState["turn"] = "light",
): MancalaState {
  return {
    ...createMancala(),
    pits,
    turn,
    winner: null,
    past: [],
    log: [],
    last: null,
  };
}

function total(pits: number[]) {
  return pits.reduce((sum, seeds) => sum + seeds, 0);
}

describe("mancala", () => {
  it("starts a game of Kalah with four seeds and light to play", () => {
    const state = createMancala();
    expect(state.pits.slice(0, 6)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(state.pits.slice(7, 13)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(state.pits[6]).toBe(0);
    expect(state.pits[13]).toBe(0);
    expect(state.turn).toBe("light");
    expect(total(state.pits)).toBe(48);
    expect(getLegalPits(state)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("sows counterclockwise and skips the rival store", () => {
    const light = applyMancala(
      withPits([1, 0, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0, 3]),
      5,
    );
    expect(light.last?.path).toEqual([6, 7, 8, 9, 10, 11, 12, 0]);
    expect(light.pits[13]).toBe(3);

    const dark = applyMancala(
      withPits([0, 0, 0, 0, 0, 0, 3, 0, 1, 0, 0, 0, 9, 0], "dark"),
      12,
    );
    expect(dark.last?.path).toEqual([13, 0, 1, 2, 3, 4, 5, 7, 8]);
    expect(dark.pits[6]).toBe(3);
    expect(total(dark.pits)).toBe(
      total([0, 0, 0, 0, 0, 0, 3, 0, 1, 0, 0, 0, 9, 0]),
    );
  });

  it("grants another turn when the last seed lands in your store", () => {
    const next = applyMancala(
      withPits([6, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0]),
      0,
    );
    expect(next.turn).toBe("light");
    expect(next.winner).toBeNull();
    expect(next.pits[6]).toBe(1);
  });

  it("captures the opposite pit when the last seed opens an empty pit of yours", () => {
    const next = applyMancala(
      withPits([1, 0, 3, 1, 1, 1, 0, 2, 0, 0, 0, 4, 0, 0]),
      0,
    );
    expect(next.last?.capturedFrom).toBe(11);
    expect(next.last?.captured).toBe(4);
    expect(next.pits[1]).toBe(0);
    expect(next.pits[11]).toBe(0);
    expect(next.pits[6]).toBe(5);
    expect(next.turn).toBe("dark");
    expect(next.winner).toBeNull();
    expect(total(next.pits)).toBe(13);
  });

  it("does not capture when the opposite pit is empty", () => {
    const next = applyMancala(
      withPits([1, 0, 3, 1, 1, 1, 0, 2, 0, 0, 0, 0, 0, 0]),
      0,
    );
    expect(next.last?.capturedFrom).toBeNull();
    expect(next.pits[1]).toBe(1);
    expect(next.pits[6]).toBe(0);
  });

  it("sweeps the remaining seeds when one side is empty", () => {
    const next = applyMancala(
      withPits([0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 0, 0]),
      5,
    );
    expect(next.winner).toBe("dark");
    expect(next.pits[6]).toBe(1);
    expect(next.pits[13]).toBe(2);
    expect(next.pits.slice(0, 6).every((seeds) => seeds === 0)).toBe(true);
    expect(getLegalPits(next)).toEqual([]);
    expect(total(next.pits)).toBe(3);
  });

  it("lets berry open", () => {
    const state = createMancala("dark");
    expect(state.turn).toBe("dark");
    expect(getLegalPits(state)).toEqual([7, 8, 9, 10, 11, 12]);
  });

  it("rejects an empty pit or a rival pit and undoes a sow", () => {
    const state = createMancala();
    expect(applyMancala(state, 7)).toBe(state);
    const emptied = withPits(
      state.pits.map((seeds, index) => (index === 0 ? 0 : seeds)),
    );
    expect(applyMancala(emptied, 0)).toBe(emptied);
    const played = applyMancala(state, 0);
    const undone = undoMancala(played);
    expect(undone.pits).toEqual(state.pits);
    expect(undone.turn).toBe("light");
    expect(undone.last).toBeNull();
  });
});
