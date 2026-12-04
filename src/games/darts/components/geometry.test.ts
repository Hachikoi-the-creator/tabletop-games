import { describe, expect, it } from "vitest";
import {
  boardPercent,
  shownPoint,
  tiltFor,
  toArea,
  toBoard,
  type Layout,
} from "./geometry";

const layout: Layout = {
  left: 100,
  top: 50,
  width: 400,
  height: 533,
  center: { x: 200, y: 180 },
  unit: 150,
  hand: { x: 200, y: 407 },
};

describe("darts geometry", () => {
  it("round-trips between the screen and the board", () => {
    const point = toBoard(layout, 100 + 200 + 75, 50 + 180 - 30);
    expect(point.x).toBeCloseTo(0.5);
    expect(point.y).toBeCloseTo(-0.2);
    expect(toArea(layout, point)).toEqual({ x: 275, y: 150 });
  });

  it("keeps the aim near the board", () => {
    const point = toBoard(layout, 100 + 200 + 1500, 50 + 180);
    expect(point.x).toBeCloseTo(1.3);
    expect(point.y).toBeCloseTo(0);
  });

  it("clamps wild misses and maps darts into the board square", () => {
    expect(shownPoint({ x: 3, y: -3 })).toEqual({ x: 1.22, y: -1.22 });
    expect(boardPercent({ x: 0, y: 0 })).toEqual({ left: 50, top: 50 });
    expect(boardPercent({ x: 1, y: -1 })).toEqual({ left: 92.5, top: 7.5 });
    expect(tiltFor({ x: -0.5, y: 0 })).toBe(-8);
  });
});
