import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createChess,
  playMove,
  undoChess,
  type ChessMove,
  type ChessState,
} from "./logic/engine";

type ChessStore = ChessState & {
  gameId: number;
  flipped: boolean;
  play: (move: ChessMove) => void;
  undo: () => void;
  newGame: () => void;
  toggleFlip: () => void;
};

/** Seat 0, the room host, plays Berry's dark pieces; the guest plays light and moves first. */
export const CHESS_SIDES = ["dark", "light"] as const;

export const useChess = create<ChessStore>((set, get) => ({
  ...createChess(),
  gameId: 0,
  flipped: false,
  play: (move) => {
    const current = get();
    const next = playMove(current, move);
    if (next === current) return;
    set(next);
    const record = next.moves.at(-1);
    playSfx(record?.captured ? "capture" : "wood", { delay: 0.18 });
    if (next.winner) playSfx("win", { delay: 0.5 });
    else if (next.draw) playSfx("draw", { delay: 0.5 });
    else if (next.check) playSfx("check", { delay: 0.3 });
  },
  undo: () => {
    const current = get();
    const next = undoChess(current);
    if (next !== current) set(next);
  },
  newGame: () => set({ ...createChess(), gameId: get().gameId + 1 }),
  toggleFlip: () => set((state) => ({ flipped: !state.flipped })),
}));

bindOnline({
  game: "chess",
  store: useChess,
  sides: CHESS_SIDES,
  turn: (state) => state.turn,
  actions: ["play", "undo", "newGame"],
  gated: ["play"],
  local: ["flipped"],
});

trackScore(useChess, CHESS_SIDES);
