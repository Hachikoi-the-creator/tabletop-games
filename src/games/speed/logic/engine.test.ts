import { describe, expect, it } from "vitest";
import type { Card, Rank } from "@/lib/cards";
import {
  cardsLeft,
  createSpeed,
  isStuck,
  pileFor,
  playCard,
  turnSides,
  type SpeedState,
} from "./engine";

const c = (rank: Rank): Card => ({ rank, suit: "diamonds" });
const ranks = (cards: Card[]) => cards.map((card) => card.rank);

function table(parts: {
  dark?: Rank[];
  light?: Rank[];
  darkDraw?: Rank[];
  lightDraw?: Rank[];
  centers?: [Rank[], Rank[]];
  sides?: [Rank[], Rank[]];
}): SpeedState {
  return {
    ...createSpeed(() => 0),
    hands: { dark: (parts.dark ?? []).map(c), light: (parts.light ?? []).map(c) },
    draws: { dark: (parts.darkDraw ?? []).map(c), light: (parts.lightDraw ?? []).map(c) },
    centers: [(parts.centers?.[0] ?? []).map(c), (parts.centers?.[1] ?? []).map(c)],
    sides: [(parts.sides?.[0] ?? []).map(c), (parts.sides?.[1] ?? []).map(c)],
  };
}

describe("speed", () => {
  it("deals every card", () => {
    const state = createSpeed();
    expect(state.hands.dark).toHaveLength(5);
    expect(state.draws.light).toHaveLength(15);
    expect(state.sides[0]).toHaveLength(5);
    expect(state.centers[1]).toHaveLength(1);
    const total =
      cardsLeft(state, "dark") +
      cardsLeft(state, "light") +
      state.sides.flat().length +
      state.centers.flat().length;
    expect(total).toBe(52);
  });

  it("plays one rank up or down and refills the hand", () => {
    const state = table({ dark: [6, 9], darkDraw: [2, 3], light: [4], centers: [[5], [12]] });
    const next = playCard(state, "dark", 0);
    expect(ranks(next.centers[0])).toEqual([5, 6]);
    expect(ranks(next.hands.dark)).toEqual([9, 2]);
    expect(ranks(next.draws.dark)).toEqual([3]);
    expect(next.lastPlay).toMatchObject({ player: "dark", pile: 0 });
  });

  it("joins ace and king, and lets you pick a pile", () => {
    const state = table({ dark: [1], darkDraw: [], light: [4], centers: [[2], [13]] });
    expect(ranks(playCard(state, "dark", 0, 1).centers[1])).toEqual([13, 1]);
    expect(pileFor(state, c(1))).toBe(0);
  });

  it("rejects cards that do not fit", () => {
    const state = table({ dark: [8], light: [4], centers: [[5], [12]] });
    expect(playCard(state, "dark", 0)).toBe(state);
    expect(playCard(state, "dark", 3)).toBe(state);
    expect(playCard(state, "light", 0, 1)).toBe(state);
  });

  it("wins when hand and draw pile are both empty", () => {
    const state = table({ dark: [6], light: [9], centers: [[5], [12]] });
    expect(playCard(state, "dark", 0).winner).toBe("dark");
  });

  it("turns the side stacks only when nobody can play", () => {
    const open = table({ dark: [6], light: [9], centers: [[5], [12]], sides: [[3], [8]] });
    expect(turnSides(open)).toBe(open);
    const stuck = table({ dark: [9], light: [9], centers: [[5], [2]], sides: [[3, 7], [8]] });
    expect(isStuck(stuck)).toBe(true);
    const turned = turnSides(stuck);
    expect(ranks(turned.centers[0])).toEqual([5, 3]);
    expect(ranks(turned.centers[1])).toEqual([2, 8]);
    expect(ranks(turned.sides[0])).toEqual([7]);
    expect(turned.stalls).toBe(1);
  });

  it("rebuilds the side stacks from under the center tops", () => {
    const stuck = table({ dark: [9], light: [9], centers: [[2, 3, 5], [6, 2]] });
    const turned = turnSides(stuck);
    expect(ranks(turned.centers[0])).toEqual([5, 2]);
    expect(ranks(turned.centers[1])).toEqual([2, 3]);
    expect(ranks(turned.sides[0])).toEqual([6]);
    expect(turned.sides[1]).toEqual([]);
  });

  it("ends a deadlock with the fewest cards winning", () => {
    const state = table({ dark: [9], light: [9, 9], lightDraw: [], centers: [[5], [2]] });
    expect(turnSides(state).winner).toBe("dark");
    const even = table({ dark: [9], light: [9], centers: [[5], [2]] });
    expect(turnSides(even).draw).toBe(true);
  });
});
