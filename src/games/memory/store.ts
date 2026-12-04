import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createMemory,
  flipCard,
  resolveMemory,
  undoMemory,
  type MemoryState,
  type Player,
} from "./logic/engine";

type MemoryStore = MemoryState & {
  gameId: number;
  pendingStart: boolean;
  pending: "match" | "mismatch" | null;
  play: (index: number) => void;
  resolve: () => void;
  undo: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
};

export const MEMORY_SIDES = ["dark", "light"] as const;

export const useMemory = create<MemoryStore>((set, get) => ({
  ...createMemory(),
  gameId: 0,
  pendingStart: true,
  pending: null,
  play: (index) => {
    const current = get();
    if (
      current.winner ||
      current.draw ||
      current.pendingStart ||
      current.pending
    )
      return;
    const next = flipCard(current, index);
    if (next === current) return;
    const second = next.open.length === 2 ? next.open[1] : undefined;
    const first = next.open[0];
    const matched =
      second !== undefined &&
      first !== undefined &&
      next.cards[first]?.icon === next.cards[second]?.icon;
    set({
      ...next,
      pending: second === undefined ? null : matched ? "match" : "mismatch",
    });
    playSfx("flip");
    if (second === undefined) return;
    playSfx(matched ? "match" : "mismatch", { delay: 0.35 });
  },
  resolve: () => {
    const current = get();
    const next = resolveMemory(current);
    if (next === current) {
      set({ pending: null });
      return;
    }
    set({ ...next, pending: null });
    if (next.winner) playSfx("win");
    else if (next.draw) playSfx("draw");
    else if (!next.last?.matched) playSfx("flip", { volume: 0.7 });
  },
  undo: () => {
    const current = get();
    if (current.past.length === 0 || current.pendingStart) return;
    const next = undoMemory(current);
    if (next === current) return;
    set({ ...next, pending: null });
  },
  newGame: () => set({ pendingStart: true, pending: null }),
  begin: (player) => {
    set({
      ...createMemory(player),
      gameId: get().gameId + 1,
      pendingStart: false,
      pending: null,
    });
  },
}));

bindOnline({
  game: "memory",
  store: useMemory,
  sides: MEMORY_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame"],
  gated: ["play"],
  snapshots: ["begin"],
});

trackScore(useMemory, MEMORY_SIDES);
