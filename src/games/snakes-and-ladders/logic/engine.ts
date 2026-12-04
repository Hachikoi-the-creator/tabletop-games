export type Player = "dark" | "light";

export const GOAL = 100;
export const COLUMNS = 10;
export const DIE_FACES = 6;

/** The classic board: the foot of each ladder and where it leads. */
export const LADDERS: Readonly<Record<number, number>> = {
  1: 38,
  4: 14,
  9: 31,
  21: 42,
  28: 84,
  36: 44,
  51: 67,
  71: 91,
  80: 100,
};

/** The head of each snake and its tail. */
export const SNAKES: Readonly<Record<number, number>> = {
  16: 6,
  47: 26,
  49: 11,
  56: 53,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  98: 78,
};

export type Hop = {
  player: Player;
  roll: number;
  from: number;
  /** Each square the token touches while counting the roll, ending on the one it lands on. */
  path: number[];
  via: "ladder" | "snake" | null;
  /** Where the token rests after any ladder or snake. */
  to: number;
};

type SnakesCore = {
  positions: Record<Player, number>;
  turn: Player;
  winner: Player | null;
  last: Hop | null;
  /** True when the player just rolled a six and rolls again. */
  again: boolean;
};

export type SnakesState = SnakesCore & {
  past: SnakesCore[];
};

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

export function createSnakes(first: Player = "dark"): SnakesState {
  return {
    positions: { dark: 0, light: 0 },
    turn: first,
    winner: null,
    last: null,
    again: false,
    past: [],
  };
}

export function isRoll(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= DIE_FACES;
}

/** Turns a random number from 0 up to 1 into a die face. */
export function rollFrom(random: number) {
  return Math.min(DIE_FACES, Math.floor(random * DIE_FACES) + 1);
}

/** Counts out a roll. Overshooting 100 bounces back by the extra steps. */
export function walk(from: number, roll: number) {
  const path: number[] = [];
  let square = from;
  let step = 1;
  for (let count = 0; count < roll; count += 1) {
    if (square === GOAL) step = -1;
    square += step;
    path.push(square);
  }
  return path;
}

/** Grid position of a square, with row 0 at the top. Rows snake back and forth from the bottom left. */
export function squareCell(square: number) {
  const index = square - 1;
  const fromBottom = Math.floor(index / COLUMNS);
  const along = index % COLUMNS;
  return {
    row: COLUMNS - 1 - fromBottom,
    col: fromBottom % 2 === 0 ? along : COLUMNS - 1 - along,
  };
}

export function squareAt(row: number, col: number) {
  const fromBottom = COLUMNS - 1 - row;
  const along = fromBottom % 2 === 0 ? col : COLUMNS - 1 - col;
  return fromBottom * COLUMNS + along + 1;
}

function coreOf(state: SnakesState): SnakesCore {
  return {
    positions: { ...state.positions },
    turn: state.turn,
    winner: state.winner,
    last: state.last ? { ...state.last, path: state.last.path.slice() } : null,
    again: state.again,
  };
}

export function moveToken(state: SnakesState, roll: number): SnakesState {
  if (state.winner || !isRoll(roll)) return state;
  const player = state.turn;
  const from = state.positions[player];
  const path = walk(from, roll);
  const landed = path.at(-1) ?? from;
  const ladder = LADDERS[landed];
  const snake = SNAKES[landed];
  const to = ladder ?? snake ?? landed;
  const winner = to === GOAL ? player : null;
  const again = roll === DIE_FACES && !winner;
  return {
    positions: { ...state.positions, [player]: to },
    turn: winner || again ? player : opponent(player),
    winner,
    last: {
      player,
      roll,
      from,
      path,
      via: ladder ? "ladder" : snake ? "snake" : null,
      to,
    },
    again,
    past: [...state.past, coreOf(state)],
  };
}

export function undoSnakes(state: SnakesState): SnakesState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return { ...previous, past: state.past.slice(0, -1) };
}
