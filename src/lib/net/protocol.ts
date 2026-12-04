export const MULTIPLAYER_PATH = "/multiplayer";
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 4;
export const SEATS = 2;

export type Seat = 0 | 1;

export type ErrorReason = "not-found" | "full" | "bad-request";

export type ClientMessage =
  | { type: "create" }
  | { type: "join"; code: string; seat?: Seat }
  | { type: "relay"; payload: unknown }
  | { type: "leave" };

export type ServerMessage =
  | { type: "joined"; code: string; seat: Seat; peer: boolean }
  | { type: "error"; reason: ErrorReason }
  | { type: "peer"; present: boolean }
  | { type: "relay"; payload: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeCode(code: string) {
  return code
    .toUpperCase()
    .split("")
    .filter((letter) => CODE_ALPHABET.includes(letter))
    .join("")
    .slice(0, CODE_LENGTH);
}

export function isSeat(value: unknown): value is Seat {
  return value === 0 || value === 1;
}

export function parseClientMessage(raw: string): ClientMessage | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  if (data.type === "create" || data.type === "leave") return { type: data.type };
  if (data.type === "relay" && "payload" in data)
    return { type: "relay", payload: data.payload };
  if (data.type === "join" && typeof data.code === "string")
    return {
      type: "join",
      code: data.code,
      seat: isSeat(data.seat) ? data.seat : undefined,
    };
  return null;
}

export function parseServerMessage(raw: string): ServerMessage | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  if (
    data.type === "joined" &&
    typeof data.code === "string" &&
    isSeat(data.seat) &&
    typeof data.peer === "boolean"
  )
    return { type: "joined", code: data.code, seat: data.seat, peer: data.peer };
  if (
    data.type === "error" &&
    (data.reason === "not-found" ||
      data.reason === "full" ||
      data.reason === "bad-request")
  )
    return { type: "error", reason: data.reason };
  if (data.type === "peer" && typeof data.present === "boolean")
    return { type: "peer", present: data.present };
  if (data.type === "relay" && "payload" in data)
    return { type: "relay", payload: data.payload };
  return null;
}
