import { RANKS, shuffledDeck, type Card, type Random, type Rank } from "@/lib/cards";

export type Player = "dark" | "light";

export type FishAsk = {
  player: Player;
  rank: Rank;
  /** Cards handed over by the rival. */
  got: number;
  /** The card drawn from the pond after a "Go fish", if any. */
  fished: Card | null;
  /** True when the fished card was the rank asked for, so the turn continues. */
  lucky: boolean;
  /** Books laid down during this turn. */
  books: Rank[];
};

export type GoFishState = {
  hands: Record<Player, Card[]>;
  /** Face-down draw pile. The first card is the top. */
  pond: Card[];
  books: Record<Player, Rank[]>;
  turn: Player;
  winner: Player | null;
  draw: boolean;
  last: FishAsk | null;
  /** Counts each ask so the board knows when to animate. */
  asks: number;
};

export const HAND_SIZE = 7;
export const BOOK_SIZE = 4;
export const BOOK_COUNT = RANKS.length;

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

/** Sorts by rank so matching cards sit together in a hand. */
export function sortHand(hand: Card[]) {
  return hand.slice().sort((a, b) => a.rank - b.rank || a.suit.localeCompare(b.suit));
}

/** Pulls out every complete set of four. */
function layBooks(hand: Card[]) {
  const counts = new Map<Rank, number>();
  for (const card of hand) counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);
  const books = [...counts].filter(([, count]) => count === BOOK_SIZE).map(([rank]) => rank);
  return {
    hand: hand.filter((card) => !books.includes(card.rank)),
    books: books.sort((a, b) => a - b),
  };
}

export function createGoFish(first: Player = "dark", random: Random = Math.random): GoFishState {
  const deck = shuffledDeck(random);
  const dark = layBooks(deck.slice(0, HAND_SIZE));
  const light = layBooks(deck.slice(HAND_SIZE, HAND_SIZE * 2));
  return settle({
    hands: { dark: sortHand(dark.hand), light: sortHand(light.hand) },
    pond: deck.slice(HAND_SIZE * 2),
    books: { dark: dark.books, light: light.books },
    turn: first,
    winner: null,
    draw: false,
    last: null,
    asks: 0,
  });
}

export function askableRanks(state: GoFishState, player: Player): Rank[] {
  return [...new Set(state.hands[player].map((card) => card.rank))].sort((a, b) => a - b);
}

function finish(state: GoFishState): GoFishState {
  const dark = state.books.dark.length;
  const light = state.books.light.length;
  if (dark + light < BOOK_COUNT) return state;
  if (dark === light) return { ...state, draw: true };
  return { ...state, winner: dark > light ? "dark" : "light" };
}

/**
 * A player whose hand runs dry draws one card from the pond when their turn
 * comes. With an empty pond as well, the turn passes to the rival.
 */
function settle(state: GoFishState): GoFishState {
  let current = finish(state);
  for (let guard = 0; guard < 2 && !current.winner && !current.draw; guard += 1) {
    const player = current.turn;
    if (current.hands[player].length > 0) return current;
    const [card, ...pond] = current.pond;
    if (!card) {
      current = { ...current, turn: opponent(player) };
      continue;
    }
    const laid = layBooks([card]);
    current = finish({
      ...current,
      hands: { ...current.hands, [player]: laid.hand },
      pond,
    });
  }
  return current;
}

/**
 * Asks the rival for a rank you hold. If they have any, you take them all and
 * go again. If not, you go fish; drawing the rank you asked for also lets you go again.
 */
export function askFor(state: GoFishState, rank: Rank): GoFishState {
  if (state.winner || state.draw) return state;
  const player = state.turn;
  const rival = opponent(player);
  if (!state.hands[player].some((card) => card.rank === rank)) return state;
  const given = state.hands[rival].filter((card) => card.rank === rank);
  const rivalHand = state.hands[rival].filter((card) => card.rank !== rank);
  let fished: Card | null = null;
  let pond = state.pond;
  if (given.length === 0) {
    [fished = null] = pond;
    pond = pond.slice(fished ? 1 : 0);
  }
  const laid = layBooks([...state.hands[player], ...given, ...(fished ? [fished] : [])]);
  const lucky = fished?.rank === rank;
  const again = given.length > 0 || lucky;
  return settle({
    ...state,
    hands: { [player]: sortHand(laid.hand), [rival]: rivalHand } as Record<Player, Card[]>,
    pond,
    books: { ...state.books, [player]: [...state.books[player], ...laid.books] },
    turn: again ? player : rival,
    last: { player, rank, got: given.length, fished, lucky, books: laid.books },
    asks: state.asks + 1,
  });
}
