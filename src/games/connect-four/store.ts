import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createConnect,
  dropDisc,
  undoConnect,
  type ConnectState,
  type Player,
} from "./logic/engine";

type ConnectStore = ConnectState & {
  locked: boolean;
  gameId: number;
  pendingStart: boolean;
  motion: "drop" | "undo" | null;
  play: (column: number) => void;
  undo: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
};

export const CONNECT_SIDES = ["dark", "light"] as const;

export const useConnect = create<ConnectStore>((set, get) => ({
  ...createConnect(),
  locked: false,
  gameId: 0,
  pendingStart: true,
  motion: null,
  play: (column) => {
    const current = get();
    if (current.winner || current.draw || current.pendingStart) return;
    const next = dropDisc(current, column);
    if (next === current) return;
    set({ ...next, motion: "drop" });
    playSfx("drop", { delay: 0.3 });
    if (next.winner) playSfx("win", { delay: 0.5 });
    else if (next.draw) playSfx("draw", { delay: 0.5 });
  },
  undo: () => {
    const current = get();
    if (current.past.length === 0 || current.pendingStart) return;
    const next = undoConnect(current);
    if (next === current) return;
    set({ ...next, motion: "undo" });
  },
  newGame: () => set({ pendingStart: true }),
  begin: (player) => {
    const current = get();
    set({
      ...createConnect(player),
      locked: false,
      gameId: current.gameId + 1,
      pendingStart: false,
      motion: null,
    });
  },
}));

bindOnline({
  game: "connect-four",
  store: useConnect,
  sides: CONNECT_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame"],
  gated: ["play"],
  snapshots: ["begin"],
});

trackScore(useConnect, CONNECT_SIDES);
