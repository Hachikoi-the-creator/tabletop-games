export type Player = "dark" | "light";
export type Cell = Player | null;
export type Slot = { row: number; col: number };

export type ConnectCore = {
  board: Cell[][];
  turn: Player;
  winner: Player | null;
  draw: boolean;
  last: Slot | null;
  line: Slot[];
};

export type ConnectLogEntry = {
  player: Player;
  column: number;
};

export type ConnectState = ConnectCore & {
  past: ConnectCore[];
  log: ConnectLogEntry[];
};

export const ROWS = 6;
export const COLS = 7;

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

function emptyBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null),
  );
}

function cloneBoard(board: Cell[][]) {
  return board.map((row) => row.slice());
}

function coreOf(state: ConnectState): ConnectCore {
  return {
    board: cloneBoard(state.board),
    turn: state.turn,
    winner: state.winner,
    draw: state.draw,
    last: state.last ? { ...state.last } : null,
    line: state.line.map((slot) => ({ ...slot })),
  };
}

export function createConnect(first: Player = "dark"): ConnectState {
  return {
    board: emptyBoard(),
    turn: first,
    winner: null,
    draw: false,
    last: null,
    line: [],
    past: [],
    log: [],
  };
}

export function landingRow(board: Cell[][], col: number) {
  if (col < 0 || col >= COLS) return null;
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (board[row]?.[col] == null) return row;
  }
  return null;
}

export function getLegalColumns(state: ConnectState) {
  if (state.winner || state.draw) return [];
  const open: number[] = [];
  for (let col = 0; col < COLS; col += 1) {
    if (landingRow(state.board, col) !== null) open.push(col);
  }
  return open;
}

function winningLine(
  board: Cell[][],
  row: number,
  col: number,
  player: Player,
) {
  const cells: Slot[] = [];
  const seen = new Set<string>();
  for (const [dr, dc] of DIRECTIONS) {
    const run: Slot[] = [{ row, col }];
    for (const sign of [1, -1]) {
      let nextRow = row + dr * sign;
      let nextCol = col + dc * sign;
      while (board[nextRow]?.[nextCol] === player) {
        run.push({ row: nextRow, col: nextCol });
        nextRow += dr * sign;
        nextCol += dc * sign;
      }
    }
    if (run.length < 4) continue;
    for (const slot of run) {
      const key = `${slot.row}:${slot.col}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cells.push(slot);
    }
  }
  return cells;
}

export function dropDisc(state: ConnectState, col: number): ConnectState {
  if (state.winner || state.draw) return state;
  const row = landingRow(state.board, col);
  if (row === null) return state;
  const board = cloneBoard(state.board);
  const player = state.turn;
  const target = board[row];
  if (!target) return state;
  target[col] = player;
  const line = winningLine(board, row, col, player);
  const winner = line.length > 0 ? player : null;
  const draw = !winner && board[0]?.every((cell) => cell !== null) === true;
  return {
    board,
    turn: winner || draw ? player : opponent(player),
    winner,
    draw,
    last: { row, col },
    line,
    past: [...state.past, coreOf(state)],
    log: [...state.log, { player, column: col + 1 }],
  };
}

export function undoConnect(state: ConnectState): ConnectState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return {
    board: cloneBoard(previous.board),
    turn: previous.turn,
    winner: previous.winner,
    draw: previous.draw,
    last: previous.last ? { ...previous.last } : null,
    line: previous.line.map((slot) => ({ ...slot })),
    past: state.past.slice(0, -1),
    log: state.log.slice(0, -1),
  };
}
