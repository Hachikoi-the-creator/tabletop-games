import { create } from "zustand";
import { playSfx } from "@/lib/sound";
import {
  createDarts,
  nextTurn,
  throwDart,
  undoDarts,
  type DartsState,
  type Player,
  type Point,
} from "./logic/engine";

type DartsStore = DartsState & {
  gameId: number;
  pendingStart: boolean;
  flying: boolean;
  nextStart: number;
  launch: () => boolean;
  land: (point: Point) => void;
  advance: () => void;
  undo: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
  setStart: (start: number) => void;
};

export const useDarts = create<DartsStore>((set, get) => ({
  ...createDarts(),
  gameId: 0,
  pendingStart: true,
  flying: false,
  nextStart: 301,
  launch: () => {
    const current = get();
    if (
      current.pendingStart ||
      current.flying ||
      current.turnOver ||
      current.winner
    )
      return false;
    set({ flying: true });
    playSfx("throw");
    return true;
  },
  land: (point) => {
    const current = get();
    if (!current.flying) return;
    const next = throwDart(current, point);
    set({ ...next, flying: false });
    const hit = next.darts.at(-1)?.hit;
    if (next.winner) playSfx("win");
    else if (hit?.ring === "treble" || hit?.ring === "bull")
      playSfx("capture");
    else playSfx("thunk");
  },
  advance: () => {
    const current = get();
    const next = nextTurn(current);
    if (next === current) return;
    set(next);
    playSfx("move");
  },
  undo: () => {
    const current = get();
    if (current.pendingStart || current.flying) return;
    const next = undoDarts(current);
    if (next === current) return;
    set(next);
  },
  newGame: () => set({ pendingStart: true, flying: false }),
  begin: (player) => {
    const current = get();
    set({
      ...createDarts(player, current.nextStart),
      gameId: current.gameId + 1,
      pendingStart: false,
      flying: false,
    });
  },
  setStart: (nextStart) => set({ nextStart }),
}));
