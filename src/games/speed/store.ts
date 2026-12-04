import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createSpeed,
  playCard,
  turnSides,
  type Player,
  type SpeedState,
} from "./logic/engine";

type SpeedStore = SpeedState & {
  gameId: number;
  pendingStart: boolean;
  play: (player: Player, index: number) => void;
  /** Turns the side stacks when nobody can play. Deterministic, so each device runs it on its own timer. */
  stall: () => void;
  newGame: () => void;
  begin: () => void;
};

export const SPEED_SIDES = ["dark", "light"] as const;

export const useSpeed = create<SpeedStore>((set, get) => ({
  ...createSpeed(),
  gameId: 0,
  pendingStart: true,
  play: (player, index) => {
    const current = get();
    if (current.pendingStart) return;
    const next = playCard(current, player, index);
    if (next === current) return;
    set(next);
    playSfx("card");
    if (next.winner) playSfx("win", { delay: 0.3 });
  },
  stall: () => {
    const current = get();
    const next = turnSides(current);
    if (next === current) return;
    set(next);
    if (next.winner) playSfx("win", { delay: 0.2 });
    else if (next.draw) playSfx("draw", { delay: 0.2 });
    else {
      playSfx("deal");
      playSfx("deal", { delay: 0.12 });
    }
  },
  newGame: () => set({ pendingStart: true }),
  begin: () => {
    set({ ...createSpeed(), gameId: get().gameId + 1, pendingStart: false });
    playSfx("shuffle");
  },
}));

bindOnline({
  game: "speed",
  store: useSpeed,
  sides: SPEED_SIDES,
  actions: ["play", "newGame"],
  actors: ["play"],
  snapshots: ["begin"],
  hostAuthority: true,
});

trackScore(useSpeed, SPEED_SIDES);
