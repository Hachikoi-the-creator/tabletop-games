import { describe, expect, it } from "vitest";
import {
  BOXES,
  createDots,
  drawLine,
  undoDots,
  type DotsState,
  type Edge,
} from "./engine";

function play(state: DotsState, edges: Edge[]) {
  return edges.reduce((current, edge) => drawLine(current, edge), state);
}

describe("dots and boxes", () => {
  it("starts empty with the chosen side to draw", () => {
    const state = createDots();
    expect(state.turn).toBe("dark");
    expect(state.scores).toEqual({ dark: 0, light: 0 });
    expect(state.boxes.flat().every((box) => box === null)).toBe(true);
    expect(createDots("light").turn).toBe("light");
  });

  it("passes the turn when a line closes nothing", () => {
    const next = drawLine(createDots(), { dir: "h", row: 0, col: 0 });
    expect(next.turn).toBe("light");
    expect(next.scores.dark).toBe(0);
    expect(next.lines["h:0:0"]).toBe("dark");
  });

  it("claims a box and lets the same player draw again", () => {
    const state = play(createDots(), [
      { dir: "h", row: 0, col: 0 },
      { dir: "h", row: 3, col: 3 },
      { dir: "h", row: 1, col: 0 },
      { dir: "h", row: 3, col: 2 },
      { dir: "v", row: 0, col: 0 },
      { dir: "h", row: 3, col: 1 },
      { dir: "v", row: 0, col: 1 },
    ]);
    expect(state.boxes[0]?.[0]).toBe("dark");
    expect(state.scores.dark).toBe(1);
    expect(state.turn).toBe("dark");
    expect(state.last?.claimed).toEqual([{ row: 0, col: 0 }]);
  });

  it("lets one line close two boxes", () => {
    const state = play(createDots(), [
      { dir: "h", row: 0, col: 0 },
      { dir: "h", row: 0, col: 1 },
      { dir: "h", row: 1, col: 0 },
      { dir: "h", row: 1, col: 1 },
      { dir: "v", row: 0, col: 0 },
      { dir: "v", row: 0, col: 2 },
      { dir: "v", row: 0, col: 1 },
    ]);
    expect(state.boxes[0]?.[0]).toBe("dark");
    expect(state.boxes[0]?.[1]).toBe("dark");
    expect(state.scores.dark).toBe(2);
    expect(state.turn).toBe("dark");
  });

  it("rejects a repeated line and a line off the grid", () => {
    const drawn = drawLine(createDots(), { dir: "h", row: 0, col: 0 });
    expect(drawLine(drawn, { dir: "h", row: 0, col: 0 })).toBe(drawn);
    expect(drawLine(drawn, { dir: "h", row: 9, col: 0 })).toBe(drawn);
    expect(drawLine(drawn, { dir: "v", row: 0, col: 9 })).toBe(drawn);
  });

  it("ends when every box is taken", () => {
    let state = createDots();
    for (let row = 0; row <= BOXES; row += 1) {
      for (let col = 0; col < BOXES; col += 1) {
        state = drawLine(state, { dir: "h", row, col });
      }
    }
    for (let row = 0; row < BOXES; row += 1) {
      for (let col = 0; col <= BOXES; col += 1) {
        state = drawLine(state, { dir: "v", row, col });
      }
    }
    expect(state.scores.dark + state.scores.light).toBe(BOXES * BOXES);
    expect(state.winner !== null || state.draw).toBe(true);
    expect(drawLine(state, { dir: "h", row: 0, col: 0 })).toBe(state);
  });

  it("undoes a line", () => {
    const state = createDots();
    const drawn = drawLine(state, { dir: "v", row: 1, col: 1 });
    const undone = undoDots(drawn);
    expect(undone.lines).toEqual({});
    expect(undone.turn).toBe("dark");
    expect(undoDots(state)).toBe(state);
  });
});
