import { JACK, shuffledDeck, type Card, type Random } from "@/lib/cards";

export type Player = "dark" | "light";

export type Slap = {
  player: Player;
  /** True when a jack was on top. */
  good: boolean;
  /** Cards won by a good slap, or 1 for the card given away by a bad one. */
  cards: number;
};

export type SlapjackState = {
  /** Face-down piles. The first card is the top. */
  piles: Record<Player, Card[]>;
  /** The face-up pile in the middle. The last card is on top. */
  center: Card[];
  turn: Player;
  winner: Player | null;
  lastSlap: Slap | null;
  /** Counts every card turned and every slap, so the board can tell new events apart. */
  beat: number;
};

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

export function createSlapjack(
  first: Player = "dark",
  random: Random = Math.random,
): SlapjackState {
  const deck = shuffledDeck(random);
  return {
    piles: {
      dark: deck.filter((_, index) => index % 2 === 0),
      light: deck.filter((_, index) => index % 2 === 1),
    },
    center: [],
    turn: first,
    winner: null,
    lastSlap: null,
    beat: 0,
  };
}

export function topOfCenter(state: SlapjackState) {
  return state.center.at(-1) ?? null;
}

/** The current player turns their top card onto the middle pile. */
export function turnCard(state: SlapjackState, player: Player): SlapjackState {
  if (state.winner || state.turn !== player) return state;
  const [card, ...rest] = state.piles[player];
  if (!card) return state;
  const rival = opponent(player);
  const piles = { ...state.piles, [player]: rest };
  const center = [...state.center, card];
  if (rest.length === 0 && piles[rival].length === 0)
    // Nobody can turn a card, so the middle pile goes back to whoever turned last.
    return {
      ...state,
      piles: { ...piles, [player]: center },
      center: [],
      lastSlap: null,
      beat: state.beat + 1,
    };
  return {
    ...state,
    piles,
    center,
    turn: piles[rival].length > 0 ? rival : player,
    lastSlap: null,
    beat: state.beat + 1,
  };
}

/**
 * Anyone may slap at any time. A jack on top wins the whole middle pile, and the
 * slapper turns next. Slapping anything else gives your top card to your rival.
 * Slapping an empty middle does nothing, so a late second slap on a jack is safe.
 */
export function slapPile(state: SlapjackState, player: Player): SlapjackState {
  if (state.winner) return state;
  const top = topOfCenter(state);
  if (!top) return state;
  const rival = opponent(player);
  if (top.rank === JACK) {
    const piles = { ...state.piles, [player]: [...state.piles[player], ...state.center] };
    return {
      ...state,
      piles,
      center: [],
      turn: player,
      winner: piles[rival].length === 0 ? player : null,
      lastSlap: { player, good: true, cards: state.center.length },
      beat: state.beat + 1,
    };
  }
  const [penalty, ...rest] = state.piles[player];
  if (!penalty)
    return {
      ...state,
      lastSlap: { player, good: false, cards: 0 },
      beat: state.beat + 1,
    };
  return {
    ...state,
    piles: { [player]: rest, [rival]: [...state.piles[rival], penalty] } as Record<Player, Card[]>,
    turn: state.turn === player && rest.length === 0 ? rival : state.turn,
    lastSlap: { player, good: false, cards: 1 },
    beat: state.beat + 1,
  };
}
