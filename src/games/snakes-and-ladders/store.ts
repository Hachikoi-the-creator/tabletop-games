import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createSnakes,
  moveToken,
  rollFrom,
  undoSnakes,
  type Player,
  type SnakesState,
} from "./logic/engine";

/** Timing shared by the board animation and the sounds that follow it, in seconds. */
export const SNAKES_TIMING = { step: 0.2, slide: 0.6 } as const;

/** Shares of the throw at which the die hits the table. */
export const DIE_BOUNCES = [0.3, 0.52, 0.68, 0.8, 0.89] as const;

/** Every throw lasts between two and three seconds. */
export function throwSeconds(random: number) {
  return 2 + Math.min(Math.max(random, 0), 1);
}

type SnakesStore = SnakesState & {
  gameId: number;
  pendingStart: boolean;
  locked: boolean;
  /** Goes up on every roll so the die tumbles on both screens. */
  rollId: number;
  /** How long the latest throw lasts, in seconds. */
  tumble: number;
  /** Picks a random face and throw length, then moves. Both are passed on so both players see the same roll. */
  roll: () => void;
  move: (value: number, seconds?: number) => void;
  unlock: () => void;
  undo: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
};

export const SNAKES_SIDES = ["dark", "light"] as const;

export const useSnakes = create<SnakesStore>((set, get) => ({
  ...createSnakes(),
  gameId: 0,
  pendingStart: true,
  locked: false,
  rollId: 0,
  tumble: throwSeconds(0.5),
  roll: () => get().move(rollFrom(Math.random()), throwSeconds(Math.random())),
  move: (value, seconds = throwSeconds(0.5)) => {
    const current = get();
    if (current.locked || current.pendingStart) return;
    const next = moveToken(current, value);
    if (next === current || !next.last) return;
    const tumble = throwSeconds(seconds - 2);
    set({ ...next, locked: true, rollId: current.rollId + 1, tumble });
    const { step } = SNAKES_TIMING;
    const arrive = tumble + next.last.path.length * step;
    DIE_BOUNCES.forEach((at, index) =>
      playSfx("dice", { delay: at * tumble - 0.03, volume: 1 - index * 0.17 }),
    );
    next.last.path.forEach((_, index) =>
      playSfx("hop", { delay: tumble + (index + 1) * step - 0.05, volume: 0.45 }),
    );
    if (next.last.via === "ladder") playSfx("climb", { delay: arrive });
    if (next.last.via === "snake") playSfx("slide", { delay: arrive });
    if (next.winner) playSfx("win", { delay: arrive + 0.5 });
    else if (next.again) playSfx("bonus", { delay: arrive + 0.2 });
  },
  unlock: () => set({ locked: false }),
  undo: () => {
    const current = get();
    if (current.locked || current.pendingStart) return;
    const next = undoSnakes(current);
    if (next !== current) set(next);
  },
  newGame: () => set({ pendingStart: true }),
  begin: (player) =>
    set({
      ...createSnakes(player),
      gameId: get().gameId + 1,
      pendingStart: false,
      locked: false,
      rollId: 0,
    }),
}));

bindOnline({
  game: "snakes-and-ladders",
  store: useSnakes,
  sides: SNAKES_SIDES,
  turn: (state) => state.turn,
  actions: ["move", "undo", "newGame"],
  gated: ["move"],
  snapshots: ["begin"],
});

trackScore(useSnakes, SNAKES_SIDES);
