import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createGomoku,
  placeStone,
  undoGomoku,
  type GomokuState,
  type Player,
} from "./logic/engine";

type GomokuStore = GomokuState & {
  gameId: number;
  pendingStart: boolean;
  play: (row: number, col: number) => void;
  undo: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
};

export const GOMOKU_SIDES = ["dark", "light"] as const;

export const useGomoku = create<GomokuStore>((set, get) => ({
  ...createGomoku(),
  gameId: 0,
  pendingStart: true,
  play: (row, col) => {
    const current = get();
    if (current.pendingStart) return;
    const next = placeStone(current, row, col);
    if (next === current) return;
    set(next);
    playSfx("stone", { delay: 0.12 });
    if (next.winner) playSfx("win", { delay: 0.45 });
    else if (next.draw) playSfx("draw", { delay: 0.45 });
  },
  undo: () => {
    const current = get();
    if (current.pendingStart) return;
    const next = undoGomoku(current);
    if (next !== current) set(next);
  },
  newGame: () => set({ pendingStart: true }),
  begin: (player) =>
    set({
      ...createGomoku(player),
      gameId: get().gameId + 1,
      pendingStart: false,
    }),
}));

bindOnline({
  game: "gomoku",
  store: useGomoku,
  sides: GOMOKU_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame"],
  gated: ["play"],
  snapshots: ["begin"],
});

trackScore(useGomoku, GOMOKU_SIDES);
