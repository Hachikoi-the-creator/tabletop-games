import { describe, expect, it } from "vitest";
import {
  RADII,
  SCATTER,
  SEGMENTS,
  SWAY,
  createDarts,
  nextTurn,
  releasePoint,
  scoreAt,
  segmentAt,
  swayAmount,
  swayAt,
  throwDart,
  undoDarts,
  visitTotal,
  type Point,
} from "./engine";

function polar(segmentIndex: number, radius: number): Point {
  const angle = (segmentIndex * 18 * Math.PI) / 180;
  return { x: Math.sin(angle) * radius, y: -Math.cos(angle) * radius };
}

const trebleMid = (RADII.trebleInner + RADII.trebleOuter) / 2;
const doubleMid = (RADII.doubleInner + RADII.doubleOuter) / 2;
const T20 = polar(0, trebleMid);
const S20 = polar(0, 0.4);
const D20 = polar(0, doubleMid);
const BULL = { x: 0, y: 0 };
const MISS = { x: 0, y: -1.4 };

describe("darts scoring", () => {
  it("maps every segment clockwise from 20 at the top", () => {
    SEGMENTS.forEach((segment, index) => {
      expect(segmentAt(polar(index, 0.4))).toBe(segment);
    });
    expect(segmentAt({ x: 0.3, y: 0 })).toBe(6);
    expect(segmentAt({ x: 0, y: 0.3 })).toBe(3);
    expect(segmentAt({ x: -0.3, y: 0 })).toBe(11);
  });

  it("splits segments on the wires halfway between numbers", () => {
    expect(segmentAt(polar(0.45, 0.4))).toBe(20);
    expect(segmentAt(polar(0.55, 0.4))).toBe(1);
    expect(segmentAt(polar(-0.45, 0.4))).toBe(20);
    expect(segmentAt(polar(-0.55, 0.4))).toBe(5);
  });

  it("scores rings, bulls, and misses", () => {
    expect(scoreAt(BULL)).toEqual({ ring: "bull", segment: 25, points: 50 });
    expect(scoreAt({ x: 0.07, y: 0 })).toEqual({
      ring: "outer-bull",
      segment: 25,
      points: 25,
    });
    expect(scoreAt(S20)).toEqual({ ring: "single", segment: 20, points: 20 });
    expect(scoreAt(T20)).toEqual({ ring: "treble", segment: 20, points: 60 });
    expect(scoreAt(D20)).toEqual({ ring: "double", segment: 20, points: 40 });
    expect(scoreAt(polar(0, 0.8)).ring).toBe("single");
    expect(scoreAt(MISS)).toEqual({ ring: "miss", segment: 0, points: 0 });
  });
});

describe("darts hand", () => {
  it("settles to a constant wobble, then tires up to a gentle cap", () => {
    expect(swayAmount(0)).toBe(SWAY.start);
    expect(swayAmount(300)).toBeGreaterThan(swayAmount(600));
    expect(swayAmount(600)).toBe(SWAY.steady);
    expect(swayAmount(1999)).toBe(SWAY.steady);
    expect(swayAmount(3500)).toBeGreaterThan(SWAY.steady);
    expect(swayAmount(10_000)).toBe(SWAY.max);
    expect(swayAmount(60_000)).toBe(SWAY.max);
    expect(SWAY.max).toBeLessThan(SWAY.start);
    expect(swayAmount(-50)).toBe(swayAmount(0));
  });

  it("never holds perfectly still", () => {
    const positions = [1000, 1050, 1100, 1150].map((ms) => swayAt(ms));
    const moves = positions
      .slice(1)
      .map((point, index) =>
        Math.hypot(
          point.x - (positions[index]?.x ?? 0),
          point.y - (positions[index]?.y ?? 0),
        ),
      );
    expect(Math.min(...moves)).toBeGreaterThan(0.005);
  });

  it("keeps sway inside its amount", () => {
    for (let ms = 0; ms < 6000; ms += 37) {
      const sway = swayAt(ms);
      expect(Math.abs(sway.x)).toBeLessThanOrEqual(swayAmount(ms) + 1e-9);
      expect(Math.abs(sway.y)).toBeLessThanOrEqual(swayAmount(ms) + 1e-9);
    }
  });

  it("scatters more when the hand is moving at release", () => {
    const edge = () => 0.999999;
    const still = releasePoint(BULL, 1500, 0, edge);
    const moving = releasePoint(BULL, 1500, 3, edge);
    const sway = swayAt(1500);
    const reach = (point: Point) =>
      Math.hypot(point.x - sway.x, point.y - sway.y);
    expect(reach(still)).toBeCloseTo(SCATTER, 4);
    expect(reach(moving)).toBeCloseTo(SCATTER + 0.075, 4);
    expect(reach(releasePoint(BULL, 1500, 99, edge))).toBeCloseTo(
      SCATTER + 0.1,
      4,
    );
  });

  it("lands on the swayed aim when the jitter is zero", () => {
    const point = releasePoint(T20, 1200, 0, () => 0);
    const sway = swayAt(1200);
    expect(point.x).toBeCloseTo(T20.x + sway.x);
    expect(point.y).toBeCloseTo(T20.y + sway.y);
  });
});

describe("darts 301", () => {
  it("starts both players on the chosen score", () => {
    const state = createDarts("light", 501);
    expect(state.scores).toEqual({ dark: 501, light: 501 });
    expect(state.turn).toBe("light");
    expect(state.visitStart).toBe(501);
  });

  it("subtracts each dart and ends the visit after three", () => {
    let state = createDarts();
    state = throwDart(state, T20);
    expect(state.scores.dark).toBe(241);
    expect(state.turnOver).toBe(false);
    state = throwDart(throwDart(state, S20), MISS);
    expect(state.scores.dark).toBe(221);
    expect(visitTotal(state.darts)).toBe(80);
    expect(state.turnOver).toBe(true);
    expect(throwDart(state, T20)).toBe(state);
  });

  it("passes the turn after the visit", () => {
    const thrown = throwDart(throwDart(throwDart(createDarts(), T20), T20), T20);
    const next = nextTurn(thrown);
    expect(next.turn).toBe("light");
    expect(next.darts).toEqual([]);
    expect(next.visitStart).toBe(301);
    expect(next.scores.dark).toBe(121);
    expect(nextTurn(next)).toBe(next);
  });

  it("busts back to the visit start when a dart goes under zero", () => {
    let state = createDarts("dark", 101);
    state = throwDart(state, T20);
    expect(state.scores.dark).toBe(41);
    state = throwDart(state, BULL);
    expect(state.bust).toBe(true);
    expect(state.turnOver).toBe(true);
    expect(state.scores.dark).toBe(101);
    expect(nextTurn(state).turn).toBe("light");
  });

  it("wins by hitting exactly zero", () => {
    let state = createDarts("dark", 101);
    state = throwDart(throwDart(state, T20), D20);
    expect(state.scores.dark).toBe(1);
    state = throwDart(nextTurn(throwDart(state, MISS)), MISS);
    state = nextTurn(throwDart(throwDart(state, MISS), MISS));
    state = throwDart(state, polar(1, 0.4));
    expect(state.scores.dark).toBe(0);
    expect(state.winner).toBe("dark");
    expect(nextTurn(state)).toBe(state);
    expect(throwDart(state, T20)).toBe(state);
  });

  it("undoes one dart at a time, even across a turn change", () => {
    const thrown = throwDart(throwDart(throwDart(createDarts(), T20), S20), MISS);
    const next = nextTurn(thrown);
    const back = undoDarts(next);
    expect(back.turn).toBe("dark");
    expect(back.darts).toHaveLength(2);
    expect(back.scores.dark).toBe(221);
    expect(back.turnOver).toBe(false);
    const start = undoDarts(undoDarts(back));
    expect(start.scores.dark).toBe(301);
    expect(start.past).toEqual([]);
    expect(undoDarts(start)).toBe(start);
  });
});
