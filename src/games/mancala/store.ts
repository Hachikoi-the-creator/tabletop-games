import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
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

export const MANCALA_SIDES = ["dark", "light"] as const;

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
    playSfx("seed");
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

bindOnline({
  game: "mancala",
  store: useMancala,
  sides: MANCALA_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame"],
  gated: ["play"],
  snapshots: ["begin"],
  local: ["flipped"],
});

trackScore(useMancala, MANCALA_SIDES);
