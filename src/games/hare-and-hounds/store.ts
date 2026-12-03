import { create } from "zustand";
import { playSfx } from "@/lib/sound";
import {
  applyHare,
  createHare,
  hareNodeFor,
  undoHare,
  type HareMove,
  type HareStart,
  type HareState,
} from "./logic/engine";

type HareStore = HareState & {
  locked: boolean;
  gameId: number;
  start: HareStart;
  play: (move: HareMove) => void;
  undo: () => void;
  unlock: () => void;
  newGame: () => void;
  setStart: (start: HareStart) => void;
};

export const useHare = create<HareStore>((set, get) => ({
  ...createHare(),
  locked: false,
  gameId: 0,
  start: "right",
  play: (move) => {
    const current = get();
    if (current.locked || current.winner) return;
    const next = applyHare(current, move);
    if (next === current) return;
    set({ ...next, locked: true });
    playSfx(next.winner ? "win" : "move");
  },
  undo: () => {
    const current = get();
    if (current.locked || current.past.length === 0) return;
    const next = undoHare(current);
    if (next === current) return;
    set({ ...next, locked: true });
  },
  unlock: () => set({ locked: false }),
  newGame: () => {
    set({
      ...createHare(hareNodeFor(get().start)),
      locked: false,
      gameId: get().gameId + 1,
      start: get().start,
    });
  },
  setStart: (start) => set({ start }),
}));
