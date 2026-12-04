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

/** How long a disc takes to fall into `row`, in seconds. Farther falls take longer, like real gravity. */
export function dropSeconds(row: number) {
  return 0.1 + 0.2 * Math.sqrt(row + 1);
}

/** Share of the fall animation at which the disc first hits the bottom. */
const DROP_LANDING = 0.72;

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
    const fall = dropSeconds(next.last?.row ?? 0);
    playSfx("drop", { delay: fall * DROP_LANDING });
    if (next.winner) playSfx("win", { delay: fall + 0.15 });
    else if (next.draw) playSfx("draw", { delay: fall + 0.15 });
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
