import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyHare,
  createHare,
  getLegalMoves,
  hareNodeFor,
  settleHare,
  undoHare,
  type HareState,
} from "./engine";

function position(
  partial: Partial<HareState> & Pick<HareState, "hounds" | "hare" | "turn">,
): HareState {
  return settleHare({
    sidewaysStreak: 0,
    winner: null,
    reason: null,
    past: [],
    log: [],
    ...partial,
  });
}

describe("hare and hounds", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts with the hounds to move and seven legal steps", () => {
    const state = createHare();
    expect(state.turn).toBe("hounds");
    expect(state.hare).toBe(10);
    expect(getLegalMoves(state)).toHaveLength(7);
    expect(hareNodeFor("center")).toBe(5);
    expect(hareNodeFor("right")).toBe(10);
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(hareNodeFor("random")).toBe(7);
    expect(createHare(5).hare).toBe(5);
  });

  it("stops a hound from moving backward and lets the hare move either way", () => {
    const opened = applyHare(createHare(), {
      side: "hounds",
      houndId: "h1",
      to: 2,
    });
    const afterHare = applyHare(opened, { side: "hare", to: 8 });
    const moves = getLegalMoves(afterHare);
    expect(
      moves.some(
        (move) =>
          move.side === "hounds" && move.houndId === "h1" && move.to === 0,
      ),
    ).toBe(false);
    expect(
      moves.some(
        (move) =>
          move.side === "hounds" && move.houndId === "h1" && move.to === 5,
      ),
    ).toBe(true);
    expect(afterHare.sidewaysStreak).toBe(0);
  });

  it("counts sideways hound steps and gives the hare the game on the tenth", () => {
    const sideways = applyHare(createHare(), {
      side: "hounds",
      houndId: "h2",
      to: 2,
    });
    expect(sideways.sidewaysStreak).toBe(1);
    const state = position({
      hounds: [
        { id: "h1", node: 1 },
        { id: "h2", node: 4 },
        { id: "h3", node: 6 },
      ],
      hare: 10,
      turn: "hounds",
      sidewaysStreak: 9,
    });
    const next = applyHare(state, { side: "hounds", houndId: "h1", to: 2 });
    expect(next.winner).toBe("hare");
    expect(next.reason).toBe("stalled");
  });

  it("lets the hare win by slipping past the hounds", () => {
    const byHare = position({
      hounds: [
        { id: "h1", node: 1 },
        { id: "h2", node: 4 },
        { id: "h3", node: 7 },
      ],
      hare: 2,
      turn: "hare",
    });
    const escaped = applyHare(byHare, { side: "hare", to: 0 });
    expect(escaped.winner).toBe("hare");
    expect(escaped.reason).toBe("escaped");

    const byHounds = position({
      hounds: [
        { id: "h1", node: 2 },
        { id: "h2", node: 4 },
        { id: "h3", node: 6 },
      ],
      hare: 1,
      turn: "hounds",
    });
    const leftBehind = applyHare(byHounds, {
      side: "hounds",
      houndId: "h1",
      to: 5,
    });
    expect(leftBehind.winner).toBe("hare");
    expect(leftBehind.reason).toBe("escaped");
  });

  it("lets the hounds win by cornering the hare", () => {
    const state = position({
      hounds: [
        { id: "h1", node: 7 },
        { id: "h2", node: 9 },
        { id: "h3", node: 5 },
      ],
      hare: 10,
      turn: "hounds",
    });
    const next = applyHare(state, { side: "hounds", houndId: "h3", to: 8 });
    expect(next.winner).toBe("hounds");
    expect(next.reason).toBe("trapped");
    expect(getLegalMoves(next)).toEqual([]);
  });

  it("lets the hare win when the hounds have no step and the hare is still free", () => {
    const state = position({
      hounds: [
        { id: "h1", node: 7 },
        { id: "h2", node: 8 },
        { id: "h3", node: 10 },
      ],
      hare: 9,
      turn: "hounds",
    });
    expect(state.winner).toBe("hare");
    expect(state.reason).toBe("stuck");
  });

  it("lets the hare open", () => {
    const state = createHare(10, "hare");
    expect(state.turn).toBe("hare");
    expect(getLegalMoves(state).every((move) => move.side === "hare")).toBe(
      true,
    );
  });

  it("undoes a move and ignores a move onto an occupied point", () => {
    const state = createHare();
    const played = applyHare(state, { side: "hounds", houndId: "h1", to: 2 });
    expect(undoHare(played).hounds).toEqual(state.hounds);
    expect(applyHare(state, { side: "hounds", houndId: "h1", to: 1 })).toBe(
      state,
    );
    expect(undoHare(state)).toBe(state);
  });
});
