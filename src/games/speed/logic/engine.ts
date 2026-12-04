import { adjacentRanks, shuffledDeck, type Card, type Random } from "@/lib/cards";

export type Player = "dark" | "light";
export type PileIndex = 0 | 1;

export type SpeedPlay = { player: Player; pile: PileIndex; card: Card };

export type SpeedState = {
  /** Up to five face-up cards each player can play from. */
  hands: Record<Player, Card[]>;
  /** Face-down cards that refill the hand. The first card is the top. */
  draws: Record<Player, Card[]>;
  /** The two piles everyone plays onto. The last card is on top. */
  centers: [Card[], Card[]];
  /** Spare face-down stacks turned onto the centers when nobody can play. The first card is the top. */
  sides: [Card[], Card[]];
  winner: Player | null;
  draw: boolean;
  lastPlay: SpeedPlay | null;
  /** How many times the side stacks have been turned. */
  stalls: number;
};

export const HAND_SIZE = 5;
export const DRAW_SIZE = 15;
export const SIDE_SIZE = 5;
export const PILES: readonly PileIndex[] = [0, 1];
export const PLAYERS: readonly Player[] = ["dark", "light"];

export function createSpeed(random: Random = Math.random): SpeedState {
  const deck = shuffledDeck(random);
  let cursor = 0;
  const take = (count: number) => {
    const cards = deck.slice(cursor, cursor + count);
    cursor += count;
    return cards;
  };
  const hands = { dark: take(HAND_SIZE), light: take(HAND_SIZE) };
  const draws = { dark: take(DRAW_SIZE), light: take(DRAW_SIZE) };
  const sides: [Card[], Card[]] = [take(SIDE_SIZE), take(SIDE_SIZE)];
  const centers: [Card[], Card[]] = [take(1), take(1)];
  return {
    hands,
    draws,
    centers,
    sides,
    winner: null,
    draw: false,
    lastPlay: null,
    stalls: 0,
  };
}

export function centerTop(state: SpeedState, pile: PileIndex) {
  return state.centers[pile].at(-1) ?? null;
}

export function fits(state: SpeedState, card: Card, pile: PileIndex) {
  const top = centerTop(state, pile);
  return top !== null && adjacentRanks(card.rank, top.rank);
}

/** The first pile this card can go on, preferring the left one. */
export function pileFor(state: SpeedState, card: Card): PileIndex | null {
  return PILES.find((pile) => fits(state, card, pile)) ?? null;
}

export function canPlay(state: SpeedState, player: Player) {
  return state.hands[player].some((card) => pileFor(state, card) !== null);
}

export function isStuck(state: SpeedState) {
  return !state.winner && !state.draw && PLAYERS.every((player) => !canPlay(state, player));
}

export function cardsLeft(state: SpeedState, player: Player) {
  return state.hands[player].length + state.draws[player].length;
}

/** Plays a hand card one rank above or below a center card. Ace and king are neighbors. */
export function playCard(
  state: SpeedState,
  player: Player,
  index: number,
  pile?: PileIndex,
): SpeedState {
  if (state.winner || state.draw) return state;
  const card = state.hands[player][index];
  if (!card) return state;
  const target = pile ?? pileFor(state, card);
  if (target === null || !fits(state, card, target)) return state;
  const hand = state.hands[player].filter((_, at) => at !== index);
  const [refill, ...draw] = state.draws[player];
  const centers: [Card[], Card[]] = [state.centers[0], state.centers[1]];
  centers[target] = [...centers[target], card];
  const next: SpeedState = {
    ...state,
    hands: { ...state.hands, [player]: refill ? [...hand, refill] : hand },
    draws: { ...state.draws, [player]: refill ? draw : [] },
    centers,
    lastPlay: { player, pile: target, card },
  };
  if (cardsLeft(next, player) === 0) return { ...next, winner: player };
  return next;
}

/**
 * When neither player can move, each side stack turns a card onto its center pile.
 * Once the side stacks are gone, everything under the two center tops becomes the
 * new side stacks. If even that is empty, the game ends and fewer cards wins.
 */
export function turnSides(state: SpeedState): SpeedState {
  if (!isStuck(state)) return state;
  let sides = state.sides;
  let centers = state.centers;
  if (sides[0].length === 0 && sides[1].length === 0) {
    const pool = [...centers[0].slice(0, -1), ...centers[1].slice(0, -1)];
    if (pool.length === 0) return settleStalemate(state);
    sides = [
      pool.filter((_, index) => index % 2 === 0),
      pool.filter((_, index) => index % 2 === 1),
    ];
    centers = [centers[0].slice(-1), centers[1].slice(-1)];
  }
  const nextCenters: [Card[], Card[]] = [centers[0], centers[1]];
  const nextSides: [Card[], Card[]] = [sides[0], sides[1]];
  for (const pile of PILES) {
    const [card, ...rest] = nextSides[pile];
    if (!card) continue;
    nextCenters[pile] = [...nextCenters[pile], card];
    nextSides[pile] = rest;
  }
  return {
    ...state,
    centers: nextCenters,
    sides: nextSides,
    lastPlay: null,
    stalls: state.stalls + 1,
  };
}

function settleStalemate(state: SpeedState): SpeedState {
  const dark = cardsLeft(state, "dark");
  const light = cardsLeft(state, "light");
  if (dark === light) return { ...state, draw: true };
  return { ...state, winner: dark < light ? "dark" : "light" };
}
