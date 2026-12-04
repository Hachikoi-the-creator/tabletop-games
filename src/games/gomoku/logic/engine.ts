export type Player = "dark" | "light";
export type Cell = Player | null;
export type Slot = { row: number; col: number };
export type GomokuMove = Slot & { player: Player };

export type GomokuState = {
  board: Cell[][];
  turn: Player;
  winner: Player | null;
  draw: boolean;
  line: Slot[];
  /** Every stone in the order it was placed. Undo replays from this, so no board copies are kept. */
  moves: GomokuMove[];
};

export const SIZE = 15;
export const WIN_LENGTH = 5;

const LETTERS = "ABCDEFGHJKLMNOP";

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
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => null),
  );
}

export function createGomoku(first: Player = "dark"): GomokuState {
  return {
    board: emptyBoard(),
    turn: first,
    winner: null,
    draw: false,
    line: [],
    moves: [],
  };
}

/** Names a point the way Go boards do: letters across (skipping I), numbers up from the bottom. */
export function pointName(row: number, col: number) {
  return `${LETTERS[col] ?? "?"}${SIZE - row}`;
}

export function inBounds(row: number, col: number) {
  return row >= 0 && row < SIZE && col >= 0 && col < SIZE;
}

/** The longest run through a stone in any direction, if it reaches five. Freestyle rules: six or more also wins. */
function winningLine(board: Cell[][], row: number, col: number, player: Player) {
  for (const [dr, dc] of DIRECTIONS) {
    const run: Slot[] = [{ row, col }];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (board[r]?.[c] === player) {
        run.push({ row: r, col: c });
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (run.length >= WIN_LENGTH)
      return run.sort((a, b) => a.row - b.row || a.col - b.col);
  }
  return [];
}

export function placeStone(
  state: GomokuState,
  row: number,
  col: number,
): GomokuState {
  if (state.winner || state.draw) return state;
  if (!inBounds(row, col) || state.board[row]?.[col] !== null) return state;
  const board = state.board.map((line) => line.slice());
  const player = state.turn;
  const target = board[row];
  if (!target) return state;
  target[col] = player;
  const line = winningLine(board, row, col, player);
  const winner = line.length > 0 ? player : null;
  const moves = [...state.moves, { row, col, player }];
  const draw = !winner && moves.length === SIZE * SIZE;
  return {
    board,
    turn: winner || draw ? player : opponent(player),
    winner,
    draw,
    line,
    moves,
  };
}

export function undoGomoku(state: GomokuState): GomokuState {
  const last = state.moves.at(-1);
  if (!last) return state;
  const board = state.board.map((line) => line.slice());
  const target = board[last.row];
  if (target) target[last.col] = null;
  return {
    board,
    turn: last.player,
    winner: null,
    draw: false,
    line: [],
    moves: state.moves.slice(0, -1),
  };
}
