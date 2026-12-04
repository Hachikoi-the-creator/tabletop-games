export type Player = "dark" | "light";

/** Board-space point. The origin is the bullseye, 1 is the outer edge of the double ring, and y grows downward. */
export type Point = { x: number; y: number };

export type Ring =
  | "bull"
  | "outer-bull"
  | "single"
  | "treble"
  | "double"
  | "miss";

export type Hit = {
  ring: Ring;
  segment: number;
  points: number;
};

export type Dart = { point: Point; hit: Hit };

export type DartsCore = {
  start: number;
  scores: Record<Player, number>;
  visitStart: number;
  turn: Player;
  darts: Dart[];
  bust: boolean;
  turnOver: boolean;
  winner: Player | null;
};

export type DartsState = DartsCore & { past: DartsCore[] };

export const STARTS = [101, 301, 501] as const;
export const DARTS_PER_VISIT = 3;

/** Clockwise from the top. */
export const SEGMENTS = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
] as const;

/** Ring edges, a little wider than regulation so casual throws still land trebles. */
export const RADII = {
  bull: 0.045,
  outerBull: 0.1,
  trebleInner: 0.56,
  trebleOuter: 0.63,
  doubleInner: 0.93,
  doubleOuter: 1,
} as const;

const SETTLE_MS = 600;
const TIRE_MS = 2000;
export const SWAY = {
  start: 0.17,
  steady: 0.075,
  max: 0.13,
  /** Growth per second of holding once the hand starts to tire. */
  tire: 0.02,
} as const;
/** Scatter radius of a release from a still hand. */
export const SCATTER = 0.045;

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

export function segmentAt(point: Point) {
  const degrees = (Math.atan2(point.x, -point.y) * 180) / Math.PI;
  const turned = ((((degrees + 9) % 360) + 360) % 360) / 18;
  const index = Math.floor(turned);
  return SEGMENTS[index] ?? 20;
}

export function scoreAt(point: Point): Hit {
  const distance = Math.hypot(point.x, point.y);
  if (distance <= RADII.bull) return { ring: "bull", segment: 25, points: 50 };
  if (distance <= RADII.outerBull)
    return { ring: "outer-bull", segment: 25, points: 25 };
  if (distance > RADII.doubleOuter)
    return { ring: "miss", segment: 0, points: 0 };
  const segment = segmentAt(point);
  if (distance >= RADII.doubleInner)
    return { ring: "double", segment, points: segment * 2 };
  if (distance >= RADII.trebleInner && distance <= RADII.trebleOuter)
    return { ring: "treble", segment, points: segment * 3 };
  return { ring: "single", segment, points: segment };
}

/**
 * How far the hand wanders while holding. It is shaky at first, settles to a
 * wobble that never goes away, then tires slowly up to a gentle cap.
 */
export function swayAmount(holdMs: number) {
  const ms = Math.max(0, holdMs);
  if (ms < SETTLE_MS)
    return SWAY.start - (ms / SETTLE_MS) * (SWAY.start - SWAY.steady);
  if (ms < TIRE_MS) return SWAY.steady;
  return Math.min(SWAY.steady + ((ms - TIRE_MS) / 1000) * SWAY.tire, SWAY.max);
}

/** A slow drift plus a quick tremor, so the aim is never perfectly still. */
export function swayAt(holdMs: number): Point {
  const amount = swayAmount(holdMs);
  const t = Math.max(0, holdMs) / 1000;
  return {
    x:
      amount *
      (Math.sin(t * 4.1) * 0.6 +
        Math.sin(t * 9.3 + 1.3) * 0.25 +
        Math.sin(t * 23 + 0.7) * 0.15),
    y:
      amount *
      (Math.cos(t * 3.3) * 0.6 +
        Math.sin(t * 7.7 + 0.4) * 0.25 +
        Math.cos(t * 19 + 2.1) * 0.15),
  };
}

/**
 * Where a released dart lands. `speed` is how fast the aim was moving at release, in board radii per second.
 * A still hand scatters a little; a moving one scatters more.
 */
export function releasePoint(
  aim: Point,
  holdMs: number,
  speed: number,
  random: () => number = Math.random,
): Point {
  const sway = swayAt(holdMs);
  const spread = SCATTER + Math.min(Math.max(speed, 0), 4) * 0.025;
  const angle = random() * Math.PI * 2;
  const radius = spread * Math.sqrt(random());
  return {
    x: aim.x + sway.x + Math.cos(angle) * radius,
    y: aim.y + sway.y + Math.sin(angle) * radius,
  };
}

function coreOf(state: DartsState): DartsCore {
  return {
    start: state.start,
    scores: { ...state.scores },
    visitStart: state.visitStart,
    turn: state.turn,
    darts: state.darts.map((dart) => ({
      point: { ...dart.point },
      hit: { ...dart.hit },
    })),
    bust: state.bust,
    turnOver: state.turnOver,
    winner: state.winner,
  };
}

export function createDarts(first: Player = "dark", start = 301): DartsState {
  return {
    start,
    scores: { dark: start, light: start },
    visitStart: start,
    turn: first,
    darts: [],
    bust: false,
    turnOver: false,
    winner: null,
    past: [],
  };
}

export function visitTotal(darts: Dart[]) {
  return darts.reduce((total, dart) => total + dart.hit.points, 0);
}

export function throwDart(state: DartsState, point: Point): DartsState {
  if (state.winner || state.turnOver || state.darts.length >= DARTS_PER_VISIT)
    return state;
  const hit = scoreAt(point);
  const darts = [...state.darts, { point: { ...point }, hit }];
  const remaining = state.scores[state.turn] - hit.points;
  const bust = remaining < 0;
  const won = remaining === 0;
  return {
    ...state,
    scores: {
      ...state.scores,
      [state.turn]: bust ? state.visitStart : remaining,
    },
    darts,
    bust,
    turnOver: bust || won || darts.length === DARTS_PER_VISIT,
    winner: won ? state.turn : null,
    past: [...state.past, coreOf(state)],
  };
}

/** Pulls the darts and hands the oche to the other player. Not recorded in history, so undo steps back one dart. */
export function nextTurn(state: DartsState): DartsState {
  if (!state.turnOver || state.winner) return state;
  const turn = opponent(state.turn);
  return {
    ...state,
    turn,
    visitStart: state.scores[turn],
    darts: [],
    bust: false,
    turnOver: false,
  };
}

export function undoDarts(state: DartsState): DartsState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return { ...coreOf({ ...previous, past: [] }), past: state.past.slice(0, -1) };
}
