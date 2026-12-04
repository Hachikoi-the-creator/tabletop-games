export type Suit = "hearts" | "diamonds" | "clubs" | "spades";
/** 1 is the ace, 11 the jack, 12 the queen, and 13 the king. */
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
export type Card = { suit: Suit; rank: Rank };
export type Random = () => number;

export const SUITS: readonly Suit[] = ["spades", "hearts", "diamonds", "clubs"];
export const RANKS: readonly Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
export const JACK: Rank = 11;

export function createDeck(): Card[] {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ suit, rank })));
}

/** Fisher–Yates shuffle that leaves the input untouched. */
export function shuffle<T>(items: readonly T[], random: Random = Math.random) {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = copy[index] as T;
    copy[index] = copy[swap] as T;
    copy[swap] = current;
  }
  return copy;
}

export function shuffledDeck(random: Random = Math.random) {
  return shuffle(createDeck(), random);
}

export function cardId(card: Card) {
  return `${card.rank}-${card.suit}`;
}

export function isRed(card: Card) {
  return card.suit === "hearts" || card.suit === "diamonds";
}

const faces: Partial<Record<Rank, string>> = { 1: "A", 11: "J", 12: "Q", 13: "K" };

export function rankLabel(rank: Rank) {
  return faces[rank] ?? String(rank);
}

export const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: "♠",
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
};

/** Ace counts high, so it beats a king. */
export function highValue(rank: Rank) {
  return rank === 1 ? 14 : rank;
}

/** True when two ranks are one apart, with ace and king joined in a loop. */
export function adjacentRanks(a: Rank, b: Rank) {
  const gap = Math.abs(a - b);
  return gap === 1 || gap === 12;
}
