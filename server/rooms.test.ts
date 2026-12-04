import { describe, expect, it } from "vitest";
import type { ServerMessage } from "../src/lib/net/protocol.ts";
import { EMPTY_ROOM_TTL_MS, RoomHub, type Peer } from "./rooms.ts";

function client() {
  const inbox: ServerMessage[] = [];
  const peer: Peer = {
    send: (data) => inbox.push(JSON.parse(data) as ServerMessage),
  };
  return { peer, inbox, last: () => inbox.at(-1) };
}

function setup() {
  let clock = 0;
  const hub = new RoomHub(
    () => 0,
    () => clock,
  );
  return {
    hub,
    tick: (ms: number) => {
      clock += ms;
    },
  };
}

const create = JSON.stringify({ type: "create" });
const join = (code: string, seat?: number) =>
  JSON.stringify({ type: "join", code, seat });

describe("RoomHub", () => {
  it("creates a room and seats the creator first", () => {
    const { hub } = setup();
    const host = client();
    hub.handle(host.peer, create);
    expect(host.last()).toEqual({
      type: "joined",
      code: "AAAA",
      seat: 0,
      peer: false,
    });
  });

  it("lets a friend join by code, in any case, and tells the host", () => {
    const { hub } = setup();
    const host = client();
    const guest = client();
    hub.handle(host.peer, create);
    hub.handle(guest.peer, join("aaaa"));
    expect(guest.last()).toEqual({
      type: "joined",
      code: "AAAA",
      seat: 1,
      peer: true,
    });
    expect(host.last()).toEqual({ type: "peer", present: true });
  });

  it("rejects unknown codes, full rooms, and garbage", () => {
    const { hub } = setup();
    const host = client();
    const guest = client();
    const third = client();
    hub.handle(third.peer, join("ZZZZ"));
    expect(third.last()).toEqual({ type: "error", reason: "not-found" });
    hub.handle(host.peer, create);
    hub.handle(guest.peer, join("AAAA"));
    hub.handle(third.peer, join("AAAA"));
    expect(third.last()).toEqual({ type: "error", reason: "full" });
    hub.handle(third.peer, "not json");
    expect(third.last()).toEqual({ type: "error", reason: "bad-request" });
  });

  it("relays payloads only to the other seat", () => {
    const { hub } = setup();
    const host = client();
    const guest = client();
    const outsider = client();
    hub.handle(host.peer, create);
    hub.handle(guest.peer, join("AAAA"));
    hub.handle(
      host.peer,
      JSON.stringify({ type: "relay", payload: { kind: "route" } }),
    );
    expect(guest.last()).toEqual({ type: "relay", payload: { kind: "route" } });
    expect(host.last()).toEqual({ type: "peer", present: true });
    hub.handle(outsider.peer, JSON.stringify({ type: "relay", payload: 1 }));
    expect(outsider.inbox).toEqual([]);
  });

  it("keeps a seat open for a reconnecting player", () => {
    const { hub } = setup();
    const host = client();
    const guest = client();
    hub.handle(host.peer, create);
    hub.handle(guest.peer, join("AAAA"));
    hub.leave(host.peer);
    expect(guest.last()).toEqual({ type: "peer", present: false });
    const back = client();
    hub.handle(back.peer, join("AAAA", 0));
    expect(back.last()).toEqual({
      type: "joined",
      code: "AAAA",
      seat: 0,
      peer: true,
    });
  });

  it("forgets rooms that stay empty", () => {
    const { hub, tick } = setup();
    const host = client();
    hub.handle(host.peer, create);
    hub.leave(host.peer);
    tick(EMPTY_ROOM_TTL_MS - 1);
    hub.sweep();
    expect(hub.roomCount).toBe(1);
    tick(2);
    hub.sweep();
    expect(hub.roomCount).toBe(0);
  });
});
