export type Player = "light" | "dark";

export type MancalaCore = {
  pits: number[];
  turn: Player;
  winner: Player | "draw" | null;
};

export type SowAction = {
  id: number;
  from: number;
  path: number[];
  before: number[];
  after: number[];
  capturedFrom: number | null;
  captured: number;
  extra: boolean;
};

export type MancalaLogEntry = {
  player: Player;
  pit: number;
};

export type MancalaState = MancalaCore & {
  past: MancalaCore[];
  log: MancalaLogEntry[];
  last: SowAction | null;
};

export const PITS_PER_SIDE = 6;
export const STARTING_SEEDS = 4;
export const LIGHT_STORE = 6;
export const DARK_STORE = 13;

let sowIds = 0;

/**
 * Kalah, counterclockwise from the bottom-left:
 * 0–5 light pits, 6 light store, 7–12 dark pits, 13 dark store.
 * On screen the top row reads 12…7 so the pits line up with their opposites.
 * Sowing skips the rival store.
 */
export function createMancala(first: Player = "light"): MancalaState {
  const pits = Array.from({ length: 14 }, () => 0);
  for (let pit = 0; pit < PITS_PER_SIDE; pit += 1) {
    pits[pit] = STARTING_SEEDS;
    pits[pit + 7] = STARTING_SEEDS;
  }
  return { pits, turn: first, winner: null, past: [], log: [], last: null };
}

export function ownsPit(player: Player, pit: number) {
  return player === "light" ? pit >= 0 && pit <= 5 : pit >= 7 && pit <= 12;
}

export function pitLabel(pit: number) {
  if (pit <= 5) return pit + 1;
  return 13 - pit;
}

function storeOf(player: Player) {
  return player === "light" ? LIGHT_STORE : DARK_STORE;
}

function rivalStore(player: Player) {
  return player === "light" ? DARK_STORE : LIGHT_STORE;
}

function sideEmpty(pits: number[], player: Player) {
  const start = player === "light" ? 0 : 7;
  for (let pit = start; pit < start + PITS_PER_SIDE; pit += 1) {
    if (pits[pit] > 0) return false;
  }
  return true;
}

function finish(pits: number[]) {
  if (!sideEmpty(pits, "light") && !sideEmpty(pits, "dark")) {
    return { pits, winner: null as Player | "draw" | null };
  }
  const next = pits.slice();
  for (let pit = 0; pit < PITS_PER_SIDE; pit += 1) {
    next[LIGHT_STORE] += next[pit];
    next[pit] = 0;
    next[DARK_STORE] += next[pit + 7];
    next[pit + 7] = 0;
  }
  let winner: Player | "draw" | null = "draw";
  if (next[LIGHT_STORE] > next[DARK_STORE]) winner = "light";
  else if (next[DARK_STORE] > next[LIGHT_STORE]) winner = "dark";
  return { pits: next, winner };
}

export function getLegalPits(state: MancalaState) {
  if (state.winner) return [];
  const pits: number[] = [];
  for (let pit = 0; pit < state.pits.length; pit += 1) {
    if (ownsPit(state.turn, pit) && state.pits[pit] > 0) pits.push(pit);
  }
  return pits;
}

function snapshot(state: MancalaState): MancalaCore {
  return { pits: state.pits, turn: state.turn, winner: state.winner };
}

export function applyMancala(state: MancalaState, pit: number): MancalaState {
  if (!getLegalPits(state).includes(pit)) return state;
  const before = state.pits;
  const pits = before.slice();
  let seeds = pits[pit] ?? 0;
  pits[pit] = 0;
  let index = pit;
  const path: number[] = [];
  const skip = rivalStore(state.turn);
  while (seeds > 0) {
    index = (index + 1) % pits.length;
    if (index === skip) continue;
    pits[index] += 1;
    seeds -= 1;
    path.push(index);
  }

  const last = path.at(-1);
  let capturedFrom: number | null = null;
  let captured = 0;
  if (last !== undefined && ownsPit(state.turn, last) && pits[last] === 1) {
    const opposite = 12 - last;
    if ((pits[opposite] ?? 0) > 0) {
      captured = pits[opposite] ?? 0;
      capturedFrom = opposite;
      pits[storeOf(state.turn)] += captured + 1;
      pits[opposite] = 0;
      pits[last] = 0;
    }
  }

  const ended = finish(pits);
  const extraTurn =
    capturedFrom === null &&
    last === storeOf(state.turn) &&
    ended.winner === null;
  return {
    pits: ended.pits,
    turn:
      ended.winner || extraTurn
        ? state.turn
        : state.turn === "light"
          ? "dark"
          : "light",
    winner: ended.winner,
    past: [...state.past, snapshot(state)],
    log: [...state.log, { player: state.turn, pit }],
    last: {
      id: (sowIds += 1),
      from: pit,
      path,
      before,
      after: ended.pits,
      capturedFrom,
      captured,
      extra: extraTurn,
    },
  };
}

export function undoMancala(state: MancalaState): MancalaState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return {
    ...previous,
    past: state.past.slice(0, -1),
    log: state.log.slice(0, -1),
    last: null,
  };
}
