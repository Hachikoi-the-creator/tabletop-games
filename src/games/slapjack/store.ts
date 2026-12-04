import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createSlapjack,
  slapPile,
  turnCard,
  type Player,
  type SlapjackState,
} from "./logic/engine";

type SlapjackStore = SlapjackState & {
  gameId: number;
  pendingStart: boolean;
  flip: (player: Player) => void;
  slap: (player: Player) => void;
  newGame: () => void;
  begin: (player: Player) => void;
};

export const SLAPJACK_SIDES = ["dark", "light"] as const;

export const useSlapjack = create<SlapjackStore>((set, get) => ({
  ...createSlapjack(),
  gameId: 0,
  pendingStart: true,
  flip: (player) => {
    const current = get();
    if (current.pendingStart) return;
    const next = turnCard(current, player);
    if (next === current) return;
    set(next);
    playSfx("card");
  },
  slap: (player) => {
    const current = get();
    if (current.pendingStart) return;
    const next = slapPile(current, player);
    if (next === current) return;
    set(next);
    playSfx("slap");
    if (next.winner) playSfx("win", { delay: 0.35 });
    else if (next.lastSlap?.good) playSfx("capture", { delay: 0.15 });
    else playSfx("mismatch", { delay: 0.15 });
  },
  newGame: () => set({ pendingStart: true }),
  begin: (player) => {
    set({
      ...createSlapjack(player),
      gameId: get().gameId + 1,
      pendingStart: false,
    });
    playSfx("shuffle");
  },
}));

bindOnline({
  game: "slapjack",
  store: useSlapjack,
  sides: SLAPJACK_SIDES,
  actions: ["flip", "slap", "newGame"],
  actors: ["flip", "slap"],
  snapshots: ["begin"],
  hostAuthority: true,
});

trackScore(useSlapjack, SLAPJACK_SIDES);
