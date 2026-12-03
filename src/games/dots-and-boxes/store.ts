import { create } from "zustand";
import { playSfx } from "@/lib/sound";
import {
  createDots,
  drawLine,
  undoDots,
  type DotsState,
  type Edge,
  type Player,
} from "./logic/engine";

type DotsStore = DotsState & {
  gameId: number;
  pendingStart: boolean;
  play: (edge: Edge) => void;
  undo: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
};

export const useDots = create<DotsStore>((set, get) => ({
  ...createDots(),
  gameId: 0,
  pendingStart: true,
  play: (edge) => {
    const current = get();
    if (current.winner || current.draw || current.pendingStart) return;
    const next = drawLine(current, edge);
    if (next === current) return;
    set(next);
    if (next.winner || next.draw) playSfx("win");
    else if ((next.last?.claimed.length ?? 0) > 0) playSfx("capture");
    else playSfx("move");
  },
  undo: () => {
    const current = get();
    if (current.past.length === 0 || current.pendingStart) return;
    const next = undoDots(current);
    if (next === current) return;
    set(next);
  },
  newGame: () => set({ pendingStart: true }),
  begin: (player) => {
    set({
      ...createDots(player),
      gameId: get().gameId + 1,
      pendingStart: false,
    });
  },
}));
