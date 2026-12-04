import { beforeEach, describe, expect, it, vi } from "vitest";

const sent = vi.hoisted(() => [] as unknown[]);

vi.mock("@/store/onlineStore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/store/onlineStore")>();
  return {
    ...actual,
    sendToPeer: (payload: unknown) => {
      sent.push(payload);
    },
  };
});

const { useOnline } = await import("@/store/onlineStore");
const { useConnect } = await import("@/games/connect-four/store");
const { applyGamePayload } = await import("./sync");
const { createConnect } = await import("@/games/connect-four/logic/engine");
const { useSlapjack } = await import("@/games/slapjack/store");
const { createSlapjack } = await import("@/games/slapjack/logic/engine");

function slapTable() {
  return {
    ...createSlapjack("dark", () => 0),
    piles: {
      dark: [{ rank: 2, suit: "clubs" } as const],
      light: [{ rank: 4, suit: "clubs" } as const],
    },
    center: [{ rank: 11, suit: "clubs" } as const],
    gameId: 0,
    pendingStart: false,
  };
}

function seat(value: 0 | 1 | null) {
  useOnline.setState(
    value === null
      ? { mode: "local", code: null, seat: null }
      : { mode: "online", code: "ABCD", seat: value },
  );
}

function reset() {
  useConnect.setState({
    ...createConnect(),
    locked: false,
    gameId: 0,
    pendingStart: false,
    motion: null,
  });
}

describe("online sync", () => {
  beforeEach(() => {
    sent.length = 0;
    reset();
    seat(null);
  });

  it("stays out of the way when playing locally", () => {
    useConnect.getState().play(3);
    expect(useConnect.getState().board.flat().filter(Boolean)).toHaveLength(1);
    expect(sent).toEqual([]);
  });

  it("sends a move with the position it was played from", () => {
    seat(0);
    useConnect.getState().play(3);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      kind: "action",
      game: "connect-four",
      name: "play",
      args: [3],
      before: { turn: "dark" },
    });
  });

  it("only lets the player whose turn it is move", () => {
    seat(1);
    useConnect.getState().play(3);
    expect(useConnect.getState().board.flat().filter(Boolean)).toHaveLength(0);
    expect(sent).toEqual([]);
  });

  it("lets only the host pick who starts, and sends the new table", () => {
    useConnect.setState({ pendingStart: true });
    seat(1);
    useConnect.getState().begin("light");
    expect(useConnect.getState().pendingStart).toBe(true);
    seat(0);
    useConnect.getState().begin("light");
    expect(useConnect.getState().turn).toBe("light");
    expect(sent[0]).toMatchObject({
      kind: "snapshot",
      game: "connect-four",
      state: { turn: "light", pendingStart: false },
    });
  });

  it("replays a friend's move from their position", () => {
    seat(0);
    useConnect.getState().play(2);
    const move = sent[0];
    const after = useConnect.getState().board;
    reset();
    useConnect.setState({ motion: "undo" });
    seat(1);
    expect(applyGamePayload(move)).toBe(true);
    expect(useConnect.getState().board).toEqual(after);
    expect(useConnect.getState().turn).toBe("light");
    expect(useConnect.getState().motion).toBe("drop");
    expect(sent).toHaveLength(1);
  });

  it("sends a guest's real-time move to the host instead of playing it", () => {
    useSlapjack.setState(slapTable());
    seat(1);
    useSlapjack.getState().slap("light");
    expect(useSlapjack.getState().center).toHaveLength(1);
    expect(sent).toEqual([
      { kind: "request", game: "slapjack", name: "slap", args: ["light"] },
    ]);
    useSlapjack.getState().slap("dark");
    expect(sent).toHaveLength(1);
  });

  it("has the host apply a guest's request and share the result", () => {
    useSlapjack.setState(slapTable());
    seat(0);
    applyGamePayload({ kind: "request", game: "slapjack", name: "slap", args: ["dark"] });
    expect(sent).toEqual([]);
    applyGamePayload({ kind: "request", game: "slapjack", name: "slap", args: ["light"] });
    expect(useSlapjack.getState().piles.light).toHaveLength(2);
    expect(useSlapjack.getState().center).toEqual([]);
    expect(sent[0]).toMatchObject({
      kind: "action",
      game: "slapjack",
      name: "slap",
      args: ["light"],
      before: { center: [{ rank: 11, suit: "clubs" }] },
    });
  });

  it("ignores requests on the guest's side", () => {
    useSlapjack.setState(slapTable());
    seat(1);
    applyGamePayload({ kind: "request", game: "slapjack", name: "slap", args: ["light"] });
    expect(useSlapjack.getState().center).toHaveLength(1);
  });

  it("ignores payloads that are not game updates", () => {
    expect(applyGamePayload({ kind: "route", route: "darts" })).toBe(false);
    expect(applyGamePayload(null)).toBe(false);
  });
});
