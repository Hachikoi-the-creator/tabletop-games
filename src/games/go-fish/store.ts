import { create } from "zustand";
import type { Rank } from "@/lib/cards";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import { askFor, createGoFish, type GoFishState, type Player } from "./logic/engine";

type GoFishStore = GoFishState & {
  gameId: number;
  pendingStart: boolean;
  ask: (rank: Rank) => void;
  newGame: () => void;
  begin: (player: Player) => void;
};

export const FISH_SIDES = ["dark", "light"] as const;

export const useGoFish = create<GoFishStore>((set, get) => ({
  ...createGoFish(),
  gameId: 0,
  pendingStart: true,
  ask: (rank) => {
    const current = get();
    if (current.pendingStart) return;
    const next = askFor(current, rank);
    if (next === current || !next.last) return;
    set(next);
    const { got, fished, lucky, books } = next.last;
    if (got > 0) playSfx("deal");
    else if (fished) playSfx("card", { delay: 0.1 });
    if (lucky) playSfx("bonus", { delay: 0.35 });
    if (books.length > 0) playSfx("match", { delay: 0.45 });
    if (next.winner) playSfx("win", { delay: 0.8 });
    else if (next.draw) playSfx("draw", { delay: 0.8 });
  },
  newGame: () => set({ pendingStart: true }),
  begin: (player) => {
    set({
      ...createGoFish(player),
      gameId: get().gameId + 1,
      pendingStart: false,
    });
    playSfx("shuffle");
  },
}));

bindOnline({
  game: "go-fish",
  store: useGoFish,
  sides: FISH_SIDES,
  turn: (state) => state.turn,
  actions: ["ask", "newGame"],
  gated: ["ask"],
  snapshots: ["begin"],
});

trackScore(useGoFish, FISH_SIDES);
