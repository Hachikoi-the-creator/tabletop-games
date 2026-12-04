import { describe, expect, it } from "vitest";
import type { Card, Rank } from "@/lib/cards";
import {
  MAX_ROUNDS,
  cardCount,
  collectStakes,
  createWar,
  layCards,
  type WarState,
} from "./engine";

const c = (rank: Rank, suit: Card["suit"] = "spades"): Card => ({ rank, suit });

function table(dark: Rank[], light: Rank[]): WarState {
  return {
    ...createWar(() => 0),
    piles: { dark: dark.map((rank) => c(rank)), light: light.map((rank) => c(rank, "hearts")) },
  };
}

function battle(state: WarState) {
  return layCards(layCards(state, "dark"), "light");
}

describe("war", () => {
  it("deals the deck in half", () => {
    const state = createWar();
    expect(state.piles.dark).toHaveLength(26);
    expect(state.piles.light).toHaveLength(26);
    expect(state.phase).toBe("battle");
  });

  it("waits for both players, then the higher card takes the round", () => {
    const one = layCards(table([10, 2], [4, 3]), "dark");
    expect(one.phase).toBe("battle");
    expect(layCards(one, "dark")).toBe(one);
    const both = layCards(one, "light");
    expect(both.phase).toBe("won");
    expect(both.taker).toBe("dark");
    const collected = collectStakes(both);
    expect(collected.piles.dark.map((card) => card.rank)).toEqual([2, 10, 4]);
    expect(collected.piles.light).toHaveLength(1);
    expect(collected.rounds).toBe(1);
    expect(collected.phase).toBe("battle");
  });

  it("counts the ace high", () => {
    expect(battle(table([1, 2], [13, 2])).taker).toBe("dark");
  });

  it("goes to war on a tie: three down, one up", () => {
    const tied = battle(table([7, 2, 2, 2, 9, 5], [7, 3, 3, 3, 4, 5]));
    expect(tied.phase).toBe("war");
    expect(tied.wars).toBe(1);
    expect(tied.laid).toEqual({ dark: false, light: false });
    const fought = battle(tied);
    expect(fought.stakes.dark.map((stake) => stake.up)).toEqual([true, false, false, false, true]);
    expect(fought.taker).toBe("dark");
    const collected = collectStakes(fought);
    expect(collected.piles.dark).toHaveLength(11);
    expect(collected.piles.light).toHaveLength(1);
  });

  it("lets a short pile fight a war with what it has", () => {
    const tied = battle(table([7, 2, 2, 2, 9, 5], [7, 3, 12]));
    const fought = battle(tied);
    expect(fought.stakes.light.map((stake) => stake.up)).toEqual([true, false, true]);
    expect(fought.taker).toBe("light");
  });

  it("gives the round away when a tie leaves one side with nothing to lay", () => {
    const state = battle(table([7, 2], [7]));
    expect(state.phase).toBe("won");
    expect(state.taker).toBe("dark");
    expect(collectStakes(state).winner).toBe("dark");
  });

  it("ends when a pile runs out", () => {
    const state = collectStakes(battle(table([9], [3])));
    expect(state.winner).toBe("dark");
    expect(layCards(state, "dark")).toBe(state);
  });

  it("stops at the round limit and the bigger pile wins", () => {
    const state = { ...table([9, 5, 5], [3, 4]), rounds: MAX_ROUNDS - 1 };
    const finished = collectStakes(battle(state));
    expect(finished.winner).toBe("dark");
    expect(cardCount(finished, "dark")).toBe(4);
  });

  it("only collects a decided round", () => {
    const state = table([3], [4]);
    expect(collectStakes(state)).toBe(state);
  });
});
