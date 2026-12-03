import { describe, expect, it } from "vitest";
import {
  ICONS,
  createMemory,
  flipCard,
  resolveMemory,
  undoMemory,
  type IconName,
} from "./engine";

const deck: IconName[] = [...ICONS, ...ICONS];

describe("memory", () => {
  it("deals eight pairs and can start with either side", () => {
    const state = createMemory();
    expect(state.cards).toHaveLength(16);
    const counts = new Map<IconName, number>();
    for (const card of state.cards) {
      counts.set(card.icon, (counts.get(card.icon) ?? 0) + 1);
    }
    expect([...counts.values()].every((count) => count === 2)).toBe(true);
    expect(createMemory("light").turn).toBe("light");
  });

  it("flips one card without ending the turn", () => {
    const next = flipCard(createMemory("dark", deck), 0);
    expect(next.cards[0]?.up).toBe(true);
    expect(next.open).toEqual([0]);
    expect(next.turn).toBe("dark");
  });

  it("scores a match and lets the same player go again", () => {
    const opened = flipCard(flipCard(createMemory("dark", deck), 0), 8);
    expect(opened.open).toEqual([0, 8]);
    const next = resolveMemory(opened);
    expect(next.cards[0]?.matched).toBe(true);
    expect(next.cards[8]?.matched).toBe(true);
    expect(next.scores.dark).toBe(1);
    expect(next.turn).toBe("dark");
    expect(next.last?.matched).toBe(true);
    expect(next.open).toEqual([]);
  });

  it("turns a miss back over and passes the turn", () => {
    const opened = flipCard(flipCard(createMemory("dark", deck), 0), 1);
    const next = resolveMemory(opened);
    expect(next.cards[0]?.up).toBe(false);
    expect(next.cards[1]?.up).toBe(false);
    expect(next.scores.dark).toBe(0);
    expect(next.turn).toBe("light");
    expect(next.last?.matched).toBe(false);
  });

  it("waits to resolve before a third card can flip", () => {
    const opened = flipCard(flipCard(createMemory("dark", deck), 0), 1);
    expect(flipCard(opened, 2)).toBe(opened);
    expect(flipCard(opened, 0)).toBe(opened);
  });

  it("ends when every pair is found", () => {
    let state = createMemory("dark", deck);
    for (let index = 0; index < ICONS.length; index += 1) {
      state = resolveMemory(flipCard(flipCard(state, index), index + 8));
    }
    expect(state.scores.dark).toBe(8);
    expect(state.winner).toBe("dark");
    expect(flipCard(state, 0)).toBe(state);
  });

  it("undoes a flip", () => {
    const state = createMemory("dark", deck);
    const flipped = flipCard(state, 3);
    expect(undoMemory(flipped).cards[3]?.up).toBe(false);
    expect(undoMemory(state)).toBe(state);
  });
});
