import {
  CODE_ALPHABET,
  CODE_LENGTH,
  SEATS,
  normalizeCode,
  parseClientMessage,
  type Seat,
  type ServerMessage,
} from "../src/lib/net/protocol.ts";

export type Peer = { send: (data: string) => void };

type Room = {
  code: string;
  seats: (Peer | null)[];
  emptySince: number | null;
};

/** How long an empty room is kept so a refresh or a dropped connection can rejoin it. */
export const EMPTY_ROOM_TTL_MS = 5 * 60 * 1000;

/** Two-seat rooms addressed by a short code. Transport-agnostic so it can be tested without sockets. */
export class RoomHub {
  private rooms = new Map<string, Room>();
  private members = new Map<Peer, { code: string; seat: Seat }>();
  private random: () => number;
  private now: () => number;

  constructor(random: () => number = Math.random, now: () => number = Date.now) {
    this.random = random;
    this.now = now;
  }

  get roomCount() {
    return this.rooms.size;
  }

  handle(peer: Peer, raw: string) {
    const message = parseClientMessage(raw);
    if (!message) {
      this.send(peer, { type: "error", reason: "bad-request" });
      return;
    }
    if (message.type === "create") this.create(peer);
    if (message.type === "join") this.join(peer, message.code, message.seat);
    if (message.type === "leave") this.leave(peer);
    if (message.type === "relay") this.relay(peer, message.payload);
  }

  leave(peer: Peer) {
    const member = this.members.get(peer);
    if (!member) return;
    this.members.delete(peer);
    const room = this.rooms.get(member.code);
    if (!room) return;
    room.seats[member.seat] = null;
    this.broadcast(room, { type: "peer", present: false });
    if (room.seats.every((seat) => seat === null)) room.emptySince = this.now();
  }

  /** Drops rooms that have been empty for too long. */
  sweep() {
    const now = this.now();
    for (const [code, room] of this.rooms) {
      if (room.emptySince !== null && now - room.emptySince > EMPTY_ROOM_TTL_MS)
        this.rooms.delete(code);
    }
  }

  private send(peer: Peer, message: ServerMessage) {
    peer.send(JSON.stringify(message));
  }

  private broadcast(room: Room, message: ServerMessage, except?: Peer) {
    for (const seat of room.seats) {
      if (seat && seat !== except) this.send(seat, message);
    }
  }

  private freshCode() {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const code = Array.from(
        { length: CODE_LENGTH },
        () => CODE_ALPHABET[Math.floor(this.random() * CODE_ALPHABET.length)],
      ).join("");
      if (!this.rooms.has(code)) return code;
    }
    return null;
  }

  private create(peer: Peer) {
    this.leave(peer);
    const code = this.freshCode();
    if (!code) {
      this.send(peer, { type: "error", reason: "full" });
      return;
    }
    const room: Room = {
      code,
      seats: Array.from({ length: SEATS }, () => null),
      emptySince: null,
    };
    this.rooms.set(code, room);
    this.seat(peer, room, 0);
  }

  private join(peer: Peer, rawCode: string, wanted?: Seat) {
    const room = this.rooms.get(normalizeCode(rawCode));
    if (!room) {
      this.send(peer, { type: "error", reason: "not-found" });
      return;
    }
    const current = this.members.get(peer);
    if (current?.code === room.code) {
      this.send(peer, {
        type: "joined",
        code: room.code,
        seat: current.seat,
        peer: room.seats.some((seat, index) => seat && index !== current.seat),
      });
      return;
    }
    const free = room.seats
      .map((seat, index) => (seat === null ? index : -1))
      .filter((index) => index >= 0) as Seat[];
    const seat =
      wanted !== undefined && free.includes(wanted) ? wanted : free[0];
    if (seat === undefined) {
      this.send(peer, { type: "error", reason: "full" });
      return;
    }
    this.leave(peer);
    this.seat(peer, room, seat);
  }

  private seat(peer: Peer, room: Room, seat: Seat) {
    room.seats[seat] = peer;
    room.emptySince = null;
    this.members.set(peer, { code: room.code, seat });
    const peerPresent = room.seats.some(
      (other, index) => other !== null && index !== seat,
    );
    this.send(peer, { type: "joined", code: room.code, seat, peer: peerPresent });
    if (peerPresent) this.broadcast(room, { type: "peer", present: true }, peer);
  }

  private relay(peer: Peer, payload: unknown) {
    const member = this.members.get(peer);
    const room = member ? this.rooms.get(member.code) : undefined;
    if (!room) return;
    this.broadcast(room, { type: "relay", payload }, peer);
  }
}
