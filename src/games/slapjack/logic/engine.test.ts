import { describe, expect, it } from "vitest";
import type { Card, Rank } from "@/lib/cards";
import { createSlapjack, slapPile, turnCard, type SlapjackState } from "./engine";

const c = (rank: Rank): Card => ({ rank, suit: "clubs" });

function table(dark: Rank[], light: Rank[], center: Rank[] = []): SlapjackState {
  return {
    ...createSlapjack("dark", () => 0),
    piles: { dark: dark.map(c), light: light.map(c) },
    center: center.map(c),
  };
}

describe("slapjack", () => {
  it("deals the deck in half to the chosen starter", () => {
    const state = createSlapjack("light");
    expect(state.piles.dark).toHaveLength(26);
    expect(state.piles.light).toHaveLength(26);
    expect(state.turn).toBe("light");
  });

  it("takes turns turning cards onto the middle", () => {
    const one = turnCard(table([2, 3], [4, 5]), "dark");
    expect(one.center.map((card) => card.rank)).toEqual([2]);
    expect(one.turn).toBe("light");
    expect(turnCard(one, "dark")).toBe(one);
    const two = turnCard(one, "light");
    expect(two.center.map((card) => card.rank)).toEqual([2, 4]);
    expect(two.turn).toBe("dark");
  });

  it("gives the middle pile to whoever slaps a jack", () => {
    const state = slapPile(table([2], [5, 6], [3, 11]), "light");
    expect(state.center).toEqual([]);
    expect(state.piles.light.map((card) => card.rank)).toEqual([5, 6, 3, 11]);
    expect(state.turn).toBe("light");
    expect(state.lastSlap).toEqual({ player: "light", good: true, cards: 2 });
  });

  it("makes a wrong slap cost a card", () => {
    const state = slapPile(table([2, 3], [5], [4]), "dark");
    expect(state.piles.dark.map((card) => card.rank)).toEqual([3]);
    expect(state.piles.light.map((card) => card.rank)).toEqual([5, 2]);
    expect(state.center).toHaveLength(1);
    expect(state.lastSlap?.good).toBe(false);
  });

  it("ignores a slap on an empty middle, so a late slap on a jack is free", () => {
    const won = slapPile(table([2], [5], [11]), "dark");
    expect(slapPile(won, "light")).toBe(won);
  });

  it("lets an empty-handed player stay in by slapping the next jack", () => {
    const state = turnCard({ ...table([], [11, 4]), turn: "light" }, "light");
    expect(state.turn).toBe("light");
    const back = slapPile(state, "dark");
    expect(back.piles.dark).toHaveLength(1);
    expect(back.winner).toBeNull();
  });

  it("wins when the rival is out of cards and you take a jack", () => {
    const state = slapPile(table([3], [], [5, 11]), "dark");
    expect(state.winner).toBe("dark");
    expect(slapPile(state, "light")).toBe(state);
  });

  it("skips a player with no cards to turn", () => {
    const state = turnCard(table([2, 3], []), "dark");
    expect(state.turn).toBe("dark");
  });

  it("hands the middle back when nobody can turn a card", () => {
    const state = turnCard(table([2], [], [4, 5]), "dark");
    expect(state.center).toEqual([]);
    expect(state.piles.dark.map((card) => card.rank)).toEqual([4, 5, 2]);
  });
});
