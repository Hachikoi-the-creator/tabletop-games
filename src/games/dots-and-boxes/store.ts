import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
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

export const DOTS_SIDES = ["dark", "light"] as const;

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
    playSfx("pencil");
    if ((next.last?.claimed.length ?? 0) > 0) {
      playSfx("pencil", { delay: 0.22, volume: 0.55 });
      playSfx("box", { delay: 0.3 });
    }
    if (next.winner) playSfx("win", { delay: 0.45 });
    else if (next.draw) playSfx("draw", { delay: 0.45 });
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

bindOnline({
  game: "dots-and-boxes",
  store: useDots,
  sides: DOTS_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame"],
  gated: ["play"],
  snapshots: ["begin"],
});

trackScore(useDots, DOTS_SIDES);
