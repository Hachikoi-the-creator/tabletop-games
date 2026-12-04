import { describe, expect, it } from "vitest";
import {
  adjacentRanks,
  cardId,
  createDeck,
  highValue,
  isRed,
  rankLabel,
  shuffle,
} from "./cards";

describe("cards", () => {
  it("builds 52 distinct cards", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map(cardId)).size).toBe(52);
  });

  it("shuffles without losing or changing cards", () => {
    const deck = createDeck();
    const mixed = shuffle(deck, () => 0);
    expect(mixed).not.toEqual(deck);
    expect(mixed.map(cardId).sort()).toEqual(deck.map(cardId).sort());
    expect(deck[0]).toEqual({ suit: "spades", rank: 1 });
  });

  it("names and colors cards", () => {
    expect(rankLabel(1)).toBe("A");
    expect(rankLabel(10)).toBe("10");
    expect(rankLabel(13)).toBe("K");
    expect(isRed({ suit: "hearts", rank: 2 })).toBe(true);
    expect(isRed({ suit: "clubs", rank: 2 })).toBe(false);
  });

  it("ranks the ace high and loops it next to the king", () => {
    expect(highValue(1)).toBeGreaterThan(highValue(13));
    expect(adjacentRanks(1, 13)).toBe(true);
    expect(adjacentRanks(1, 2)).toBe(true);
    expect(adjacentRanks(5, 7)).toBe(false);
    expect(adjacentRanks(5, 5)).toBe(false);
  });
});
