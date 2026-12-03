export type Player = "dark" | "light";
export type EdgeDir = "h" | "v";

export type Edge = {
  dir: EdgeDir;
  row: number;
  col: number;
};

export type BoxClaim = {
  row: number;
  col: number;
};

export const BOXES = 4;

export type DotsCore = {
  lines: Record<string, Player>;
  boxes: (Player | null)[][];
  turn: Player;
  winner: Player | null;
  draw: boolean;
  scores: Record<Player, number>;
  last: { edge: Edge; claimed: BoxClaim[] } | null;
};

export type DotsLogEntry = {
  player: Player;
  edge: Edge;
  claimed: number;
};

export type DotsState = DotsCore & {
  past: DotsCore[];
  log: DotsLogEntry[];
};

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

export function edgeKey(edge: Edge) {
  return `${edge.dir}:${edge.row}:${edge.col}`;
}

export function boxEdges(row: number, col: number): Edge[] {
  return [
    { dir: "h", row, col },
    { dir: "h", row: row + 1, col },
    { dir: "v", row, col },
    { dir: "v", row, col: col + 1 },
  ];
}

function onBoard(edge: Edge) {
  if (edge.dir === "h") {
    return (
      edge.row >= 0 && edge.row <= BOXES && edge.col >= 0 && edge.col < BOXES
    );
  }
  return (
    edge.row >= 0 && edge.row < BOXES && edge.col >= 0 && edge.col <= BOXES
  );
}

function emptyBoxes() {
  return Array.from({ length: BOXES }, () =>
    Array.from({ length: BOXES }, () => null as Player | null),
  );
}

function coreOf(state: DotsState): DotsCore {
  return {
    lines: { ...state.lines },
    boxes: state.boxes.map((row) => row.slice()),
    turn: state.turn,
    winner: state.winner,
    draw: state.draw,
    scores: { ...state.scores },
    last: state.last
      ? {
          edge: { ...state.last.edge },
          claimed: state.last.claimed.map((box) => ({ ...box })),
        }
      : null,
  };
}

export function createDots(first: Player = "dark"): DotsState {
  return {
    lines: {},
    boxes: emptyBoxes(),
    turn: first,
    winner: null,
    draw: false,
    scores: { dark: 0, light: 0 },
    last: null,
    past: [],
    log: [],
  };
}

export function drawLine(state: DotsState, edge: Edge): DotsState {
  if (state.winner || state.draw || !onBoard(edge)) return state;
  const key = edgeKey(edge);
  if (state.lines[key]) return state;
  const lines = { ...state.lines, [key]: state.turn };
  const boxes = state.boxes.map((row) => row.slice());
  const claimed: BoxClaim[] = [];
  for (let row = 0; row < BOXES; row += 1) {
    for (let col = 0; col < BOXES; col += 1) {
      if (boxes[row]?.[col]) continue;
      const sides = boxEdges(row, col);
      if (!sides.some((side) => edgeKey(side) === key)) continue;
      if (sides.every((side) => lines[edgeKey(side)])) {
        const target = boxes[row];
        if (!target) continue;
        target[col] = state.turn;
        claimed.push({ row, col });
      }
    }
  }
  const scores = {
    ...state.scores,
    [state.turn]: state.scores[state.turn] + claimed.length,
  };
  const filled = scores.dark + scores.light === BOXES * BOXES;
  const draw = filled && scores.dark === scores.light;
  const winner =
    filled && !draw ? (scores.dark > scores.light ? "dark" : "light") : null;
  const extra = claimed.length > 0 && !filled;
  return {
    lines,
    boxes,
    turn: extra || winner || draw ? state.turn : opponent(state.turn),
    winner,
    draw,
    scores,
    last: { edge: { ...edge }, claimed },
    past: [...state.past, coreOf(state)],
    log: [
      ...state.log,
      { player: state.turn, edge: { ...edge }, claimed: claimed.length },
    ],
  };
}

export function undoDots(state: DotsState): DotsState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return {
    lines: { ...previous.lines },
    boxes: previous.boxes.map((row) => row.slice()),
    turn: previous.turn,
    winner: previous.winner,
    draw: previous.draw,
    scores: { ...previous.scores },
    last: previous.last
      ? {
          edge: { ...previous.last.edge },
          claimed: previous.last.claimed.map((box) => ({ ...box })),
        }
      : null,
    past: state.past.slice(0, -1),
    log: state.log.slice(0, -1),
  };
}
