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

  it("ignores payloads that are not game updates", () => {
    expect(applyGamePayload({ kind: "route", route: "darts" })).toBe(false);
    expect(applyGamePayload(null)).toBe(false);
  });
});
