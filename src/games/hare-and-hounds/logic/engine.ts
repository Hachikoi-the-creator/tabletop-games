export type Side = "hounds" | "hare";
export type HoundId = "h1" | "h2" | "h3";
export type HareStart = "right" | "center" | "random";
export type HareReason = "trapped" | "escaped" | "stalled" | "stuck";

export type Hound = {
  id: HoundId;
  node: number;
};

export type HareMove =
  | { side: "hare"; to: number }
  | { side: "hounds"; houndId: HoundId; to: number };

export type HareCore = {
  hounds: Hound[];
  hare: number;
  turn: Side;
  sidewaysStreak: number;
  winner: Side | null;
  reason: HareReason | null;
};

export type HareLogEntry = {
  side: Side;
  from: number;
  to: number;
  houndId?: HoundId;
};

export type HareState = HareCore & {
  past: HareCore[];
  log: HareLogEntry[];
};

/**
 * Eleven-point French military board.
 * A left tip, three columns of three, and a right tip.
 * Diagonals exist only through the centre point.
 *
 *        1       4       7
 *      / | \   / | \   / | \
 *    0 — 2 — 5 — 8 — 10
 *      \ | /   \ | /   \ | /
 *        3       6       9
 */
export const NODES = [
  { id: 0, col: 0, x: 70, y: 240 },
  { id: 1, col: 1, x: 230, y: 70 },
  { id: 2, col: 1, x: 230, y: 240 },
  { id: 3, col: 1, x: 230, y: 410 },
  { id: 4, col: 2, x: 400, y: 70 },
  { id: 5, col: 2, x: 400, y: 240 },
  { id: 6, col: 2, x: 400, y: 410 },
  { id: 7, col: 3, x: 570, y: 70 },
  { id: 8, col: 3, x: 570, y: 240 },
  { id: 9, col: 3, x: 570, y: 410 },
  { id: 10, col: 4, x: 730, y: 240 },
] as const;

export const EDGES: readonly (readonly [number, number])[] = [
  [1, 4],
  [4, 7],
  [0, 2],
  [2, 5],
  [5, 8],
  [8, 10],
  [3, 6],
  [6, 9],
  [1, 2],
  [2, 3],
  [4, 5],
  [5, 6],
  [7, 8],
  [8, 9],
  [0, 1],
  [0, 3],
  [10, 7],
  [10, 9],
  [1, 5],
  [5, 9],
  [3, 5],
  [7, 5],
];

const ADJACENT: number[][] = Array.from({ length: NODES.length }, () => []);
for (const [from, to] of EDGES) {
  ADJACENT[from]?.push(to);
  ADJACENT[to]?.push(from);
}

const RIGHT_STARTS = [7, 8, 9, 10];
const HOUND_STARTS = new Set([0, 1, 3]);

export function columnOf(node: number) {
  return NODES[node]?.col ?? 0;
}

export function neighbors(node: number) {
  return ADJACENT[node] ?? [];
}

export function hareNodeFor(start: HareStart) {
  if (start === "center") return 5;
  if (start === "random") {
    return RIGHT_STARTS[Math.floor(Math.random() * RIGHT_STARTS.length)] ?? 10;
  }
  return 10;
}

function escaped(state: Pick<HareCore, "hounds" | "hare">) {
  const hareColumn = columnOf(state.hare);
  return state.hounds.every((hound) => columnOf(hound.node) > hareColumn);
}

function rawMoves(state: HareCore): HareMove[] {
  const taken = new Set(state.hounds.map((hound) => hound.node));
  taken.add(state.hare);
  if (state.turn === "hare") {
    return neighbors(state.hare)
      .filter((to) => !taken.has(to))
      .map((to) => ({ side: "hare" as const, to }));
  }
  const moves: HareMove[] = [];
  for (const hound of state.hounds) {
    for (const to of neighbors(hound.node)) {
      if (taken.has(to) || columnOf(to) < columnOf(hound.node)) continue;
      moves.push({ side: "hounds", houndId: hound.id, to });
    }
  }
  return moves;
}

function hareDestinations(state: Pick<HareCore, "hounds" | "hare">) {
  const taken = new Set(state.hounds.map((hound) => hound.node));
  return neighbors(state.hare).filter((to) => !taken.has(to));
}

export function settleHare(state: HareState): HareState {
  if (state.winner) return state;
  if (escaped(state)) return { ...state, winner: "hare", reason: "escaped" };
  if (state.sidewaysStreak >= 10)
    return { ...state, winner: "hare", reason: "stalled" };
  // A cornered hare loses even if the hounds are also out of moves.
  if (hareDestinations(state).length === 0)
    return { ...state, winner: "hounds", reason: "trapped" };
  if (state.turn === "hounds" && rawMoves(state).length === 0) {
    return { ...state, winner: "hare", reason: "stuck" };
  }
  return state;
}

export function createHare(hareNode = 10, first: Side = "hounds"): HareState {
  const hare =
    HOUND_STARTS.has(hareNode) || hareNode < 0 || hareNode >= NODES.length
      ? 10
      : hareNode;
  return settleHare({
    hounds: [
      { id: "h1", node: 0 },
      { id: "h2", node: 1 },
      { id: "h3", node: 3 },
    ],
    hare,
    turn: first,
    sidewaysStreak: 0,
    winner: null,
    reason: null,
    past: [],
    log: [],
  });
}

export function getLegalMoves(state: HareState): HareMove[] {
  if (state.winner) return [];
  return rawMoves(state);
}

function sameMove(legal: HareMove, move: HareMove) {
  if (legal.side !== move.side || legal.to !== move.to) return false;
  if (legal.side === "hounds" && move.side === "hounds")
    return legal.houndId === move.houndId;
  return true;
}

function snapshot(state: HareState): HareCore {
  return {
    hounds: state.hounds,
    hare: state.hare,
    turn: state.turn,
    sidewaysStreak: state.sidewaysStreak,
    winner: state.winner,
    reason: state.reason,
  };
}

export function applyHare(state: HareState, move: HareMove): HareState {
  if (state.winner) return state;
  const chosen = rawMoves(state).find((legal) => sameMove(legal, move));
  if (!chosen) return state;

  let hounds = state.hounds;
  let hare = state.hare;
  let sidewaysStreak = state.sidewaysStreak;
  let from: number;
  if (chosen.side === "hare") {
    from = state.hare;
    hare = chosen.to;
  } else {
    const hound = state.hounds.find((item) => item.id === chosen.houndId);
    from = hound?.node ?? chosen.to;
    hounds = state.hounds.map((item) =>
      item.id === chosen.houndId ? { ...item, node: chosen.to } : item,
    );
    sidewaysStreak =
      columnOf(from) === columnOf(chosen.to) ? sidewaysStreak + 1 : 0;
  }

  return settleHare({
    hounds,
    hare,
    turn: state.turn === "hounds" ? "hare" : "hounds",
    sidewaysStreak,
    winner: null,
    reason: null,
    past: [...state.past, snapshot(state)],
    log: [
      ...state.log,
      {
        side: chosen.side,
        from,
        to: chosen.to,
        houndId: chosen.side === "hounds" ? chosen.houndId : undefined,
      },
    ],
  });
}

export function undoHare(state: HareState): HareState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return {
    ...previous,
    past: state.past.slice(0, -1),
    log: state.log.slice(0, -1),
  };
}
