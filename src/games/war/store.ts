import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  collectStakes,
  createWar,
  layCards,
  type Player,
  type WarState,
} from "./logic/engine";

type WarStore = WarState & {
  gameId: number;
  pendingStart: boolean;
  /** Turns cards automatically for the sides this device plays. */
  auto: boolean;
  lay: (player: Player) => void;
  /** Sweeps a decided round to its taker. Deterministic, so each device runs it on its own timer. */
  collect: () => void;
  newGame: () => void;
  begin: () => void;
  toggleAuto: () => void;
};

export const WAR_SIDES = ["dark", "light"] as const;

export const useWar = create<WarStore>((set, get) => ({
  ...createWar(),
  gameId: 0,
  pendingStart: true,
  auto: false,
  lay: (player) => {
    const current = get();
    if (current.pendingStart) return;
    const next = layCards(current, player);
    if (next === current) return;
    set(next);
    playSfx(next.phase === "battle" || current.phase === "war" ? "deal" : "card");
    if (next.phase === "war" && next.wars > current.wars) playSfx("capture", { delay: 0.25 });
  },
  collect: () => {
    const current = get();
    const next = collectStakes(current);
    if (next === current) return;
    set(next);
    playSfx("deal", { volume: 0.8 });
    if (next.winner) playSfx("win", { delay: 0.3 });
    else if (next.draw) playSfx("draw", { delay: 0.3 });
  },
  newGame: () => set({ pendingStart: true }),
  begin: () => {
    set({ ...createWar(), gameId: get().gameId + 1, pendingStart: false });
    playSfx("shuffle");
  },
  toggleAuto: () => set((state) => ({ auto: !state.auto })),
}));

bindOnline({
  game: "war",
  store: useWar,
  sides: WAR_SIDES,
  actions: ["lay", "newGame"],
  actors: ["lay"],
  snapshots: ["begin"],
  hostAuthority: true,
  local: ["auto"],
});

trackScore(useWar, WAR_SIDES);
