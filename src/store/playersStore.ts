import { create } from "zustand";
import type { StoreApi } from "zustand";
import {
  onPeerJoined,
  onPeerPayload,
  onlineSeat,
  sendToPeer,
  useOnline,
} from "@/store/onlineStore";

/** Player 1 plays the first side of every game (Berry, the hounds) and is the room host online. */
export type Slot = 0 | 1;
export type Tally = { wins: [number, number]; draws: number };

export const NAME_LENGTH = 16;

type PlayersState = {
  /** Names for pass-and-play. Empty means the default name. */
  localNames: [string, string];
  /** This device's name in online rooms. */
  myName: string;
  /** The friend's name in the current room, as they sent it. */
  peerName: string;
  localScore: Tally;
  roomScore: Tally;
  /** The room the room score belongs to. Joining another room starts a fresh score. */
  roomCode: string | null;
  setLocalNames: (names: [string, string]) => void;
  setMyName: (name: string) => void;
  record: (slot: Slot | null) => void;
  resetScore: () => void;
};

const STORAGE_KEY = "tabletop-clubhouse-players";

export function emptyTally(): Tally {
  return { wins: [0, 0], draws: 0 };
}

export function cleanName(name: string) {
  return name.replace(/\s+/g, " ").trimStart().slice(0, NAME_LENGTH);
}

function isTally(value: unknown): value is Tally {
  const tally = value as Tally | null;
  return (
    typeof tally === "object" &&
    tally !== null &&
    Array.isArray(tally.wins) &&
    tally.wins.length === 2 &&
    tally.wins.every((n) => Number.isInteger(n) && n >= 0) &&
    Number.isInteger(tally.draws) &&
    tally.draws >= 0
  );
}

function text(value: unknown) {
  return typeof value === "string" ? cleanName(value) : "";
}

function read(): Pick<PlayersState, "localNames" | "myName" | "localScore" | "roomScore" | "roomCode"> {
  const fallback = {
    localNames: ["", ""] as [string, string],
    myName: "",
    localScore: emptyTally(),
    roomScore: emptyTally(),
    roomCode: null,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const names = Array.isArray(parsed.localNames) ? parsed.localNames : [];
    return {
      localNames: [text(names[0]), text(names[1])],
      myName: text(parsed.myName),
      localScore: isTally(parsed.localScore) ? parsed.localScore : emptyTally(),
      roomScore: isTally(parsed.roomScore) ? parsed.roomScore : emptyTally(),
      roomCode: typeof parsed.roomCode === "string" ? parsed.roomCode : null,
    };
  } catch {
    return fallback;
  }
}

function save(state: PlayersState) {
  try {
    const { localNames, myName, localScore, roomScore, roomCode } = state;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ localNames, myName, localScore, roomScore, roomCode }),
    );
  } catch {
    // Storage can be full or blocked; names and scores just won't survive a reload.
  }
}

function inRoom() {
  return onlineSeat() !== null;
}

export const usePlayers = create<PlayersState>((set, get) => ({
  ...read(),
  peerName: "",
  setLocalNames: (names) =>
    set({ localNames: [cleanName(names[0]).trim(), cleanName(names[1]).trim()] }),
  setMyName: (name) => {
    const myName = cleanName(name);
    if (myName === get().myName) return;
    set({ myName });
    if (useOnline.getState().peer) sendToPeer({ kind: "profile", name: myName.trim() });
  },
  record: (slot) => {
    const key = inRoom() ? "roomScore" : "localScore";
    const tally = get()[key];
    const wins: [number, number] = [...tally.wins];
    if (slot !== null) wins[slot] += 1;
    set({ [key]: { wins, draws: tally.draws + (slot === null ? 1 : 0) } });
  },
  resetScore: () => {
    if (!inRoom()) {
      set({ localScore: emptyTally() });
      return;
    }
    set({ roomScore: emptyTally() });
    sendToPeer({ kind: "score", score: emptyTally() });
  },
}));

usePlayers.subscribe(save);

type Data = Record<string, unknown>;

/**
 * Counts a result on the scoreboard once per game, when a store's `winner`
 * appears or its `draw` turns on. `sides` maps each winner back to player 1 or 2.
 */
export function trackScore(store: StoreApi<object>, sides: readonly string[]) {
  const counted = new Set<unknown>();
  store.subscribe((state, previous) => {
    const now = state as Data;
    const before = previous as Data;
    const won = Boolean(now.winner) && !before.winner;
    const drew = Boolean(now.draw) && !before.draw && !now.winner;
    if (!won && !drew) return;
    const id = now.gameId ?? "game";
    if (counted.has(id)) return;
    counted.add(id);
    const slot = won ? sides.indexOf(String(now.winner)) : -1;
    usePlayers.getState().record(slot === 0 || slot === 1 ? slot : null);
  });
}

function isProfile(value: unknown): value is { kind: "profile"; name: string } {
  const data = value as Data | null;
  return data?.kind === "profile" && typeof data.name === "string";
}

function isScore(value: unknown): value is { kind: "score"; score: Tally } {
  const data = value as Data | null;
  return data?.kind === "score" && isTally(data.score);
}

if (typeof window !== "undefined") {
  onPeerPayload((payload) => {
    if (isProfile(payload)) usePlayers.setState({ peerName: cleanName(payload.name).trim() });
    else if (isScore(payload)) usePlayers.setState({ roomScore: payload.score });
  });
  // Whoever was already in the room keeps the score. It is sent after the game
  // tables, so any finished game in them can't be counted twice.
  onPeerJoined(() => {
    window.setTimeout(() => sendToPeer({ kind: "score", score: usePlayers.getState().roomScore }), 0);
  });
  useOnline.subscribe((state, previous) => {
    if (state.code !== null && state.code !== usePlayers.getState().roomCode)
      usePlayers.setState({ roomCode: state.code, roomScore: emptyTally(), peerName: "" });
    if (state.peer && !previous.peer)
      sendToPeer({ kind: "profile", name: usePlayers.getState().myName.trim() });
  });
}
