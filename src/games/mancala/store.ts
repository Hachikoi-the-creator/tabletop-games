import { create } from "zustand";
import { playSfx } from "@/lib/sound";
import {
  applyMancala,
  createMancala,
  undoMancala,
  type MancalaState,
  type Player,
} from "./logic/engine";

type MancalaStore = MancalaState & {
  locked: boolean;
  flipped: boolean;
  gameId: number;
  pendingStart: boolean;
  play: (pit: number) => void;
  undo: () => void;
  unlock: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
  toggleFlip: () => void;
};

export const useMancala = create<MancalaStore>((set, get) => ({
  ...createMancala(),
  locked: false,
  flipped: false,
  gameId: 0,
  pendingStart: true,
  play: (pit) => {
    const current = get();
    if (current.locked || current.winner || current.pendingStart) return;
    const next = applyMancala(current, pit);
    if (next === current) return;
    set({ ...next, locked: true });
    if (next.winner) playSfx("win");
    else if ((next.last?.captured ?? 0) > 0) playSfx("capture");
    else playSfx("move");
  },
  undo: () => {
    const current = get();
    if (current.locked || current.past.length === 0 || current.pendingStart)
      return;
    const next = undoMancala(current);
    if (next === current) return;
    set({ ...next, locked: false });
  },
  unlock: () => set({ locked: false }),
  newGame: () => set({ pendingStart: true }),
  begin: (player) =>
    set({
      ...createMancala(player),
      locked: false,
      flipped: get().flipped,
      gameId: get().gameId + 1,
      pendingStart: false,
    }),
  toggleFlip: () => set((state) => ({ flipped: !state.flipped })),
}));
