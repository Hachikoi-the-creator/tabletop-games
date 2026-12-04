import type { Point } from "../logic/engine";

/** SVG units per board radius, inside a 400-unit-wide viewBox. */
export const BOARD_SCALE = 170;
export const DART_HEIGHT = 120;
export const STUCK = { scaleX: 0.5, scaleY: 0.34 } as const;
const AIM_LIMIT = 1.3;
const SHOW_LIMIT = 1.22;

export type Layout = {
  left: number;
  top: number;
  width: number;
  height: number;
  center: Point;
  unit: number;
  hand: Point;
};

export function measureLayout(
  area: Element,
  board: Element,
  dartHeight = DART_HEIGHT,
): Layout {
  const a = area.getBoundingClientRect();
  const b = board.getBoundingClientRect();
  return {
    left: a.left,
    top: a.top,
    width: a.width,
    height: a.height,
    center: {
      x: b.left - a.left + b.width / 2,
      y: b.top - a.top + b.height / 2,
    },
    unit: (b.width * BOARD_SCALE) / 400,
    hand: { x: a.width / 2, y: a.height - dartHeight * 1.05 },
  };
}

function clampRadius(point: Point, limit: number): Point {
  const distance = Math.hypot(point.x, point.y);
  if (distance <= limit) return point;
  return { x: (point.x / distance) * limit, y: (point.y / distance) * limit };
}

/** Viewport coordinates to board space. */
export function toBoard(layout: Layout, clientX: number, clientY: number) {
  return clampRadius(
    {
      x: (clientX - layout.left - layout.center.x) / layout.unit,
      y: (clientY - layout.top - layout.center.y) / layout.unit,
    },
    AIM_LIMIT,
  );
}

/** Board space to pixels inside the play area. */
export function toArea(layout: Layout, point: Point): Point {
  return {
    x: layout.center.x + point.x * layout.unit,
    y: layout.center.y + point.y * layout.unit,
  };
}

/** Keeps wild misses stuck somewhere visible on the wall. */
export function shownPoint(point: Point): Point {
  return {
    x: Math.max(-SHOW_LIMIT, Math.min(SHOW_LIMIT, point.x)),
    y: Math.max(-SHOW_LIMIT, Math.min(SHOW_LIMIT, point.y)),
  };
}

/** Darts on the right lean right, like they would from a thrower standing at the middle. */
export function tiltFor(point: Point) {
  return point.x * 16;
}

/** Percent offsets inside the square that holds the board. */
export function boardPercent(point: Point) {
  const shown = shownPoint(point);
  const half = (BOARD_SCALE / 400) * 100;
  return { left: 50 + shown.x * half, top: 50 + shown.y * half };
}
