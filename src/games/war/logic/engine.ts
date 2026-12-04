import { highValue, shuffledDeck, type Card, type Random } from "@/lib/cards";

export type Player = "dark" | "light";
export type StakeCard = { card: Card; up: boolean };

/**
 * - `battle`: each player turns over one card.
 * - `war`: the face-up cards tied, so each player lays three down and one up.
 * - `won`: someone took the round and the cards are about to slide over.
 */
export type WarPhase = "battle" | "war" | "won";

export type WarState = {
  /** Face-down piles. The first card is the top. */
  piles: Record<Player, Card[]>;
  /** Cards each player has put into this round, oldest first. */
  stakes: Record<Player, StakeCard[]>;
  /** Who has already laid cards for the current battle or war. */
  laid: Record<Player, boolean>;
  phase: WarPhase;
  /** Who takes the round once it is `won`. */
  taker: Player | null;
  /** Ties in the current round. */
  wars: number;
  rounds: number;
  winner: Player | null;
  draw: boolean;
};

export const WAR_DOWN = 3;
/** War can run for a very long time, so the game stops here and the bigger pile wins. */
export const MAX_ROUNDS = 300;

export const PLAYERS: readonly Player[] = ["dark", "light"];

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

export function createWar(random: Random = Math.random): WarState {
  const deck = shuffledDeck(random);
  return {
    piles: {
      dark: deck.filter((_, index) => index % 2 === 0),
      light: deck.filter((_, index) => index % 2 === 1),
    },
    stakes: { dark: [], light: [] },
    laid: { dark: false, light: false },
    phase: "battle",
    taker: null,
    wars: 0,
    rounds: 0,
    winner: null,
    draw: false,
  };
}

export function topCard(state: WarState, player: Player) {
  return state.stakes[player].at(-1)?.card ?? null;
}

export function cardCount(state: WarState, player: Player) {
  return state.piles[player].length + state.stakes[player].length;
}

function finish(state: WarState): WarState {
  const dark = state.piles.dark.length;
  const light = state.piles.light.length;
  if (dark === 0 && light === 0) return { ...state, draw: true };
  if (dark === 0) return { ...state, winner: "light" };
  if (light === 0) return { ...state, winner: "dark" };
  if (state.rounds < MAX_ROUNDS) return state;
  if (dark === light) return { ...state, draw: true };
  return { ...state, winner: dark > light ? "dark" : "light" };
}

/** Lays this player's cards for the battle or war. Once both have, the round is decided. */
export function layCards(state: WarState, player: Player): WarState {
  if (state.winner || state.draw || state.phase === "won" || state.laid[player])
    return state;
  const pile = state.piles[player];
  if (pile.length === 0) return state;
  // In a war a short pile lays what it can, keeping its last card to turn face up.
  const count = state.phase === "war" ? Math.min(WAR_DOWN + 1, pile.length) : 1;
  const laid = pile.slice(0, count).map((card, index) => ({
    card,
    up: index === count - 1,
  }));
  const next: WarState = {
    ...state,
    piles: { ...state.piles, [player]: pile.slice(count) },
    stakes: { ...state.stakes, [player]: [...state.stakes[player], ...laid] },
    laid: { ...state.laid, [player]: true },
  };
  if (!next.laid[opponent(player)]) return next;
  return decide(next);
}

function decide(state: WarState): WarState {
  const dark = topCard(state, "dark");
  const light = topCard(state, "light");
  if (!dark || !light) return state;
  const gap = highValue(dark.rank) - highValue(light.rank);
  if (gap !== 0)
    return { ...state, phase: "won", taker: gap > 0 ? "dark" : "light" };
  const stuck = PLAYERS.filter((player) => state.piles[player].length === 0);
  if (stuck.length === 2) return { ...state, phase: "won", draw: true };
  const [out] = stuck;
  if (out) return { ...state, phase: "won", taker: opponent(out) };
  return {
    ...state,
    phase: "war",
    laid: { dark: false, light: false },
    wars: state.wars + 1,
  };
}

/** The round's taker puts every staked card under their pile: theirs first, then the rival's. */
export function collectStakes(state: WarState): WarState {
  if (state.phase !== "won" || !state.taker) return state;
  const taker = state.taker;
  const gathered = [
    ...state.stakes[taker],
    ...state.stakes[opponent(taker)],
  ].map((stake) => stake.card);
  return finish({
    ...state,
    piles: { ...state.piles, [taker]: [...state.piles[taker], ...gathered] },
    stakes: { dark: [], light: [] },
    laid: { dark: false, light: false },
    phase: "battle",
    taker: null,
    wars: 0,
    rounds: state.rounds + 1,
  });
}
