import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  applyHare,
  createHare,
  hareNodeFor,
  undoHare,
  type HareMove,
  type HareStart,
  type HareState,
  type Side,
} from "./logic/engine";

type HareStore = HareState & {
  locked: boolean;
  gameId: number;
  start: HareStart;
  pendingStart: boolean;
  play: (move: HareMove) => void;
  undo: () => void;
  unlock: () => void;
  newGame: () => void;
  begin: (side: Side) => void;
  setStart: (start: HareStart) => void;
};

export const HARE_SIDES = ["hounds", "hare"] as const;

export const useHare = create<HareStore>((set, get) => ({
  ...createHare(),
  locked: false,
  gameId: 0,
  start: "right",
  pendingStart: true,
  play: (move) => {
    const current = get();
    if (current.locked || current.winner || current.pendingStart) return;
    const next = applyHare(current, move);
    if (next === current) return;
    set({ ...next, locked: true });
    playSfx("hop", { delay: 0.28 });
    if (next.winner) playSfx("win", { delay: 0.6 });
  },
  undo: () => {
    const current = get();
    if (current.locked || current.past.length === 0 || current.pendingStart)
      return;
    const next = undoHare(current);
    if (next === current) return;
    set({ ...next, locked: true });
  },
  unlock: () => set({ locked: false }),
  newGame: () => set({ pendingStart: true }),
  begin: (side) => {
    const current = get();
    set({
      ...createHare(hareNodeFor(current.start), side),
      locked: false,
      gameId: current.gameId + 1,
      start: current.start,
      pendingStart: false,
    });
  },
  setStart: (start) => set({ start }),
}));

bindOnline({
  game: "hare-and-hounds",
  store: useHare,
  sides: HARE_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame", "setStart"],
  gated: ["play"],
  snapshots: ["begin"],
});

trackScore(useHare, HARE_SIDES);
