import { beforeEach, describe, expect, it, vi } from "vitest";

const net = vi.hoisted(() => ({
  sent: [] as unknown[],
  payload: [] as ((payload: unknown) => void)[],
  joined: [] as (() => void)[],
}));

vi.mock("@/store/onlineStore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/store/onlineStore")>();
  return {
    ...actual,
    sendToPeer: (payload: unknown) => {
      net.sent.push(payload);
    },
    onPeerPayload: (listener: (payload: unknown) => void) => {
      net.payload.push(listener);
      return () => undefined;
    },
    onPeerJoined: (listener: () => void) => {
      net.joined.push(listener);
      return () => undefined;
    },
  };
});

const { useOnline } = await import("@/store/onlineStore");
const { cleanName, emptyTally, trackScore, usePlayers } = await import("./playersStore");
const { create } = await import("zustand");

function receive(payload: unknown) {
  for (const listener of net.payload) listener(payload);
}

function goLocal() {
  useOnline.setState({ mode: "local", code: null, seat: null, peer: false });
}

function joinRoom(code: string, seat: 0 | 1) {
  useOnline.setState({ mode: "online", code, seat, peer: false });
}

type Table = { winner: string | null; draw: boolean; gameId: number };

function table() {
  return create<Table>(() => ({ winner: null, draw: false, gameId: 0 }));
}

describe("players store", () => {
  beforeEach(() => {
    goLocal();
    usePlayers.setState({
      localNames: ["", ""],
      myName: "",
      peerName: "",
      localScore: emptyTally(),
      roomScore: emptyTally(),
      roomCode: null,
    });
    net.sent.length = 0;
  });

  it("tidies names while keeping them short", () => {
    expect(cleanName("  Ana   Maria ")).toBe("Ana Maria ");
    expect(cleanName("x".repeat(40))).toHaveLength(16);
    usePlayers.getState().setLocalNames([" Ana ", "  "]);
    expect(usePlayers.getState().localNames).toEqual(["Ana", ""]);
  });

  it("counts a finished game once, even after undo and a replay", () => {
    const store = table();
    trackScore(store, ["dark", "light"]);
    store.setState({ winner: "light" });
    store.setState({ winner: null });
    store.setState({ winner: "light" });
    expect(usePlayers.getState().localScore).toEqual({ wins: [0, 1], draws: 0 });
    store.setState({ winner: null, gameId: 1 });
    store.setState({ draw: true });
    expect(usePlayers.getState().localScore).toEqual({ wins: [0, 1], draws: 1 });
  });

  it("maps a game's own sides to player 1 and player 2", () => {
    const store = table();
    trackScore(store, ["hounds", "hare"]);
    store.setState({ winner: "hounds" });
    expect(usePlayers.getState().localScore.wins).toEqual([1, 0]);
  });

  it("treats a winner named draw as a draw", () => {
    const store = table();
    trackScore(store, ["dark", "light"]);
    store.setState({ winner: "draw" });
    expect(usePlayers.getState().localScore).toEqual({ wins: [0, 0], draws: 1 });
  });

  it("keeps a separate score for each room", () => {
    usePlayers.setState({ localScore: { wins: [3, 1], draws: 0 } });
    joinRoom("ABCD", 0);
    usePlayers.getState().record(1);
    expect(usePlayers.getState().roomScore.wins).toEqual([0, 1]);
    expect(usePlayers.getState().localScore.wins).toEqual([3, 1]);
    goLocal();
    joinRoom("ABCD", 0);
    expect(usePlayers.getState().roomScore.wins).toEqual([0, 1]);
    joinRoom("WXYZ", 0);
    expect(usePlayers.getState().roomScore).toEqual(emptyTally());
  });

  it("swaps names with the friend when they connect", () => {
    usePlayers.getState().setMyName("Ana");
    joinRoom("ABCD", 1);
    useOnline.setState({ peer: true });
    expect(net.sent).toContainEqual({ kind: "profile", name: "Ana" });
    receive({ kind: "profile", name: "  Ben " });
    expect(usePlayers.getState().peerName).toBe("Ben");
    usePlayers.getState().setMyName("Anita");
    expect(net.sent).toContainEqual({ kind: "profile", name: "Anita" });
  });

  it("shares the room score with a friend who arrives, and adopts theirs", async () => {
    joinRoom("ABCD", 0);
    usePlayers.getState().record(0);
    for (const listener of net.joined) listener();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(net.sent).toContainEqual({ kind: "score", score: { wins: [1, 0], draws: 0 } });
    receive({ kind: "score", score: { wins: [4, 2], draws: 1 } });
    expect(usePlayers.getState().roomScore).toEqual({ wins: [4, 2], draws: 1 });
    receive({ kind: "score", score: { wins: [-1, 2], draws: 0 } });
    expect(usePlayers.getState().roomScore).toEqual({ wins: [4, 2], draws: 1 });
  });

  it("resets the room score on both devices", () => {
    joinRoom("ABCD", 0);
    usePlayers.getState().record(null);
    usePlayers.getState().resetScore();
    expect(usePlayers.getState().roomScore).toEqual(emptyTally());
    expect(net.sent).toContainEqual({ kind: "score", score: emptyTally() });
  });
});
