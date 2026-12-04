import { describe, expect, it } from "vitest";
import type { Card, Rank, Suit } from "@/lib/cards";
import { askFor, askableRanks, createGoFish, type GoFishState } from "./engine";

const suits: Suit[] = ["spades", "hearts", "diamonds", "clubs"];
const c = (rank: Rank, suit = 0): Card => ({ rank, suit: suits[suit] ?? "spades" });

function table(parts: Partial<Pick<GoFishState, "hands" | "pond" | "books" | "turn">>): GoFishState {
  return {
    ...createGoFish("dark", () => 0),
    hands: { dark: [], light: [] },
    pond: [],
    books: { dark: [], light: [] },
    ...parts,
  };
}

describe("go fish", () => {
  it("deals seven each and leaves the rest in the pond", () => {
    const state = createGoFish("light");
    const held = state.hands.dark.length + state.hands.light.length;
    const booked = (state.books.dark.length + state.books.light.length) * 4;
    expect(held + booked).toBe(14);
    expect(state.pond).toHaveLength(38);
    expect(state.turn).toBe("light");
  });

  it("only lets you ask for a rank you hold", () => {
    const state = table({ hands: { dark: [c(3)], light: [c(5)] }, pond: [c(9)] });
    expect(askableRanks(state, "dark")).toEqual([3]);
    expect(askFor(state, 5)).toBe(state);
  });

  it("takes every matching card and goes again", () => {
    const state = table({
      hands: { dark: [c(3), c(8)], light: [c(3, 1), c(3, 2), c(5)] },
      pond: [c(9)],
    });
    const next = askFor(state, 3);
    expect(next.hands.dark.map((card) => card.rank)).toEqual([3, 3, 3, 8]);
    expect(next.hands.light.map((card) => card.rank)).toEqual([5]);
    expect(next.turn).toBe("dark");
    expect(next.last).toMatchObject({ got: 2, fished: null, lucky: false });
  });

  it("goes fishing and passes the turn on a miss", () => {
    const state = table({ hands: { dark: [c(3)], light: [c(5)] }, pond: [c(9), c(10)] });
    const next = askFor(state, 3);
    expect(next.hands.dark.map((card) => card.rank)).toEqual([3, 9]);
    expect(next.pond).toHaveLength(1);
    expect(next.turn).toBe("light");
    expect(next.last?.fished).toEqual(c(9));
  });

  it("keeps the turn when the fish is the rank asked for", () => {
    const state = table({ hands: { dark: [c(3)], light: [c(5)] }, pond: [c(3, 1)] });
    const next = askFor(state, 3);
    expect(next.last?.lucky).toBe(true);
    expect(next.turn).toBe("dark");
  });

  it("lays down a book of four", () => {
    const state = table({
      hands: { dark: [c(7), c(7, 1), c(7, 2), c(2)], light: [c(7, 3), c(4)] },
      pond: [c(9)],
    });
    const next = askFor(state, 7);
    expect(next.books.dark).toEqual([7]);
    expect(next.hands.dark.map((card) => card.rank)).toEqual([2]);
    expect(next.last?.books).toEqual([7]);
  });

  it("draws for an empty hand, or passes when the pond is dry", () => {
    const state = table({
      hands: { dark: [c(7), c(7, 1), c(7, 2)], light: [c(7, 3), c(4)] },
      pond: [c(9)],
    });
    const next = askFor(state, 7);
    expect(next.turn).toBe("dark");
    expect(next.hands.dark).toEqual([c(9)]);
    const dry = askFor({ ...state, pond: [] }, 7);
    expect(dry.turn).toBe("light");
  });

  it("ends when all thirteen books are made", () => {
    const books = { dark: [1, 2, 3, 4, 5, 6] as Rank[], light: [8, 9, 10, 11, 12, 13] as Rank[] };
    const state = table({
      hands: { dark: [c(7), c(7, 1), c(7, 2)], light: [c(7, 3)] },
      books,
    });
    const next = askFor(state, 7);
    expect(next.books.dark).toHaveLength(7);
    expect(next.winner).toBe("dark");
    expect(askFor(next, 7)).toBe(next);
  });
});
