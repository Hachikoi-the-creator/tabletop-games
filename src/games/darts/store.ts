import { create } from "zustand";
import { bindOnline } from "@/lib/net/sync";
import { trackScore } from "@/store/playersStore";
import { playSfx } from "@/lib/sound";
import {
  createDarts,
  nextTurn,
  throwDart,
  undoDarts,
  type DartsState,
  type Player,
  type Point,
} from "./logic/engine";

export const DARTS_SIDES = ["dark", "light"] as const;

type DartsStore = DartsState & {
  gameId: number;
  pendingStart: boolean;
  flying: boolean;
  /** The dart in the air. Its id changes on every throw so boards on both ends replay the flight. */
  shot: { id: number; point: Point } | null;
  nextStart: number;
  throwAt: (point: Point) => void;
  land: () => void;
  advance: () => void;
  undo: () => void;
  newGame: () => void;
  begin: (player: Player) => void;
  setStart: (start: number) => void;
};

export const useDarts = create<DartsStore>((set, get) => ({
  ...createDarts(),
  gameId: 0,
  pendingStart: true,
  flying: false,
  shot: null,
  nextStart: 301,
  throwAt: (point) => {
    const current = get();
    if (
      current.pendingStart ||
      current.flying ||
      current.turnOver ||
      current.winner
    )
      return;
    set({
      flying: true,
      shot: { id: (current.shot?.id ?? 0) + 1, point: { ...point } },
    });
    playSfx("throw");
  },
  land: () => {
    const current = get();
    if (!current.flying || !current.shot) return;
    const next = throwDart(current, current.shot.point);
    set({ ...next, flying: false });
    const hit = next.darts.at(-1)?.hit;
    playSfx("thunk", { volume: hit?.ring === "miss" ? 0.6 : 1 });
    if (next.winner) playSfx("win", { delay: 0.2 });
    else if (next.bust) playSfx("bust", { delay: 0.15 });
    else if (
      hit?.ring === "treble" ||
      hit?.ring === "double" ||
      hit?.ring === "bull"
    )
      playSfx("bonus", { delay: 0.08 });
  },
  advance: () => {
    const current = get();
    const next = nextTurn(current);
    if (next === current) return;
    set(next);
    playSfx("turn");
  },
  undo: () => {
    const current = get();
    if (current.pendingStart || current.flying) return;
    const next = undoDarts(current);
    if (next === current) return;
    set(next);
  },
  newGame: () => set({ pendingStart: true, flying: false }),
  begin: (player) => {
    const current = get();
    set({
      ...createDarts(player, current.nextStart),
      gameId: current.gameId + 1,
      pendingStart: false,
      flying: false,
      shot: null,
    });
  },
  setStart: (nextStart) => set({ nextStart }),
}));

bindOnline({
  game: "darts",
  store: useDarts,
  sides: DARTS_SIDES,
  turn: (state) => state.turn,
  actions: ["throwAt", "undo", "newGame", "setStart"],
  gated: ["throwAt"],
  snapshots: ["begin"],
});

trackScore(useDarts, DARTS_SIDES);
