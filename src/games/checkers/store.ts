import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  applyMove,
  createCheckers,
  undoMove,
  type CheckersMove,
  type CheckersState,
  type Player,
} from "./logic/engine";

type CheckersStore = CheckersState & {
  locked: boolean;
  flipped: boolean;
  gameId: number;
  pendingStart: boolean;
  play: (move: CheckersMove) => void;
  undo: () => void;
  unlock: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
  toggleFlip: () => void;
};

export const CHECKERS_SIDES = ["dark", "light"] as const;

export const useCheckers = create<CheckersStore>((set, get) => ({
  ...createCheckers(),
  locked: false,
  flipped: false,
  gameId: 0,
  pendingStart: true,
  play: (move) => {
    const current = get();
    if (
      current.locked ||
      current.winner ||
      current.draw ||
      current.pendingStart
    )
      return;
    const next = applyMove(current, move);
    if (next === current) return;
    set({ ...next, locked: true });
    const entry = next.log.at(-1);
    playSfx(entry?.capture ? "capture" : "place", { delay: 0.32 });
    if (next.winner) playSfx("win", { delay: 0.55 });
    else if (next.draw) playSfx("draw", { delay: 0.55 });
  },
  undo: () => {
    const current = get();
    if (current.locked || current.past.length === 0 || current.pendingStart)
      return;
    const next = undoMove(current);
    if (next === current) return;
    set({ ...next, locked: true });
  },
  unlock: () => set({ locked: false }),
  newGame: () => set({ pendingStart: true }),
  begin: (player) => {
    set({
      ...createCheckers(player),
      locked: false,
      flipped: get().flipped,
      gameId: get().gameId + 1,
      pendingStart: false,
    });
  },
  toggleFlip: () => set((state) => ({ flipped: !state.flipped })),
}));

bindOnline({
  game: "checkers",
  store: useCheckers,
  sides: CHECKERS_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame"],
  gated: ["play"],
  snapshots: ["begin"],
  local: ["flipped"],
});

trackScore(useCheckers, CHECKERS_SIDES);
