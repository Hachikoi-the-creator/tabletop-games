import { create } from "zustand";
import {
  MULTIPLAYER_PATH,
  isSeat,
  normalizeCode,
  parseServerMessage,
  type ClientMessage,
  type ErrorReason,
  type Seat,
  type ServerMessage,
} from "@/lib/net/protocol";

export type PlayMode = "choose" | "local" | "online";
export type OnlineStatus = "idle" | "connecting" | "open" | "reconnecting";
export type OnlineError = ErrorReason | "offline";

type OnlineState = {
  mode: PlayMode;
  status: OnlineStatus;
  code: string | null;
  seat: Seat | null;
  peer: boolean;
  error: OnlineError | null;
  chooseLocal: () => void;
  chooseOnline: () => void;
  backHome: () => void;
  createRoom: () => void;
  joinRoom: (code: string) => void;
  leaveRoom: () => void;
};

const SESSION_KEY = "tabletop-clubhouse-room";
const MAX_RETRY_MS = 8000;

let socket: WebSocket | null = null;
let intent: ClientMessage | null = null;
let retries = 0;
let retryTimer: number | undefined;
const relayListeners = new Set<(payload: unknown) => void>();
const peerListeners = new Set<() => void>();

function serverUrl() {
  const override = import.meta.env.VITE_MULTIPLAYER_URL as string | undefined;
  if (override) return override;
  const scheme = window.location.protocol === "https:" ? "wss" : "ws";
  return `${scheme}://${window.location.host}${MULTIPLAYER_PATH}`;
}

function remember(code: string | null, seat: Seat | null) {
  try {
    if (code === null || seat === null) sessionStorage.removeItem(SESSION_KEY);
    else sessionStorage.setItem(SESSION_KEY, JSON.stringify({ code, seat }));
  } catch {
    // Private browsing can block storage; a refresh just won't rejoin.
  }
}

function recall(): { code: string; seat: Seat } | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { code?: unknown; seat?: unknown };
    if (typeof parsed.code !== "string" || !isSeat(parsed.seat)) return null;
    return { code: parsed.code, seat: parsed.seat };
  } catch {
    return null;
  }
}

function write(message: ClientMessage) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function scheduleReconnect() {
  window.clearTimeout(retryTimer);
  const wait = Math.min(1000 * 2 ** retries, MAX_RETRY_MS);
  retries += 1;
  retryTimer = window.setTimeout(connect, wait);
}

function connect() {
  if (typeof WebSocket === "undefined") {
    useOnline.setState({ status: "idle", error: "offline" });
    return;
  }
  const ws = new WebSocket(serverUrl());
  socket = ws;
  ws.onopen = () => {
    retries = 0;
    if (intent) ws.send(JSON.stringify(intent));
  };
  ws.onmessage = (event) => {
    const message = parseServerMessage(String(event.data));
    if (message) receive(message);
  };
  ws.onclose = () => {
    if (socket !== ws) return;
    socket = null;
    const state = useOnline.getState();
    if (state.code !== null) {
      intent = { type: "join", code: state.code, seat: state.seat ?? undefined };
      useOnline.setState({ status: "reconnecting", peer: false });
      scheduleReconnect();
      return;
    }
    if (state.status === "connecting")
      useOnline.setState({ status: "idle", error: "offline" });
  };
}

function request(message: ClientMessage) {
  intent = message;
  if (socket?.readyState === WebSocket.OPEN) {
    write(message);
    return;
  }
  if (socket?.readyState === WebSocket.CONNECTING) return;
  connect();
}

function receive(message: ServerMessage) {
  if (message.type === "joined") {
    remember(message.code, message.seat);
    useOnline.setState({
      mode: "online",
      status: "open",
      code: message.code,
      seat: message.seat,
      peer: message.peer,
      error: null,
    });
    return;
  }
  if (message.type === "error") {
    const state = useOnline.getState();
    if (state.status === "open") return;
    remember(null, null);
    window.clearTimeout(retryTimer);
    useOnline.setState({
      status: "idle",
      code: null,
      seat: null,
      peer: false,
      error: message.reason,
    });
    return;
  }
  if (message.type === "peer") {
    useOnline.setState({ peer: message.present });
    if (message.present) for (const listener of peerListeners) listener();
    return;
  }
  for (const listener of relayListeners) listener(message.payload);
}

/** Sends a payload to the other player in the room. Does nothing outside a room. */
export function sendToPeer(payload: unknown) {
  if (useOnline.getState().code === null) return;
  write({ type: "relay", payload });
}

export function onPeerPayload(listener: (payload: unknown) => void) {
  relayListeners.add(listener);
  return () => {
    relayListeners.delete(listener);
  };
}

/** Called on the player already in the room when a friend arrives, so they can share the table. */
export function onPeerJoined(listener: () => void) {
  peerListeners.add(listener);
  return () => {
    peerListeners.delete(listener);
  };
}

/** The seat this device plays, or null when not in an online room. */
export function onlineSeat(): Seat | null {
  const state = useOnline.getState();
  return state.mode === "online" && state.code !== null ? state.seat : null;
}

const saved = typeof window === "undefined" ? null : recall();

export const useOnline = create<OnlineState>((set) => ({
  mode: saved ? "online" : "choose",
  status: "idle",
  code: saved?.code ?? null,
  seat: saved?.seat ?? null,
  peer: false,
  error: null,
  chooseLocal: () => set({ mode: "local", error: null }),
  chooseOnline: () => set({ mode: "online", error: null }),
  backHome: () => set({ mode: "choose", error: null }),
  createRoom: () => {
    set({ status: "connecting", error: null });
    request({ type: "create" });
  },
  joinRoom: (code) => {
    const clean = normalizeCode(code);
    if (!clean) return;
    set({ status: "connecting", error: null });
    request({ type: "join", code: clean });
  },
  leaveRoom: () => {
    write({ type: "leave" });
    intent = null;
    window.clearTimeout(retryTimer);
    const ws = socket;
    socket = null;
    ws?.close();
    remember(null, null);
    set({
      mode: "choose",
      status: "idle",
      code: null,
      seat: null,
      peer: false,
      error: null,
    });
  },
}));

if (saved) {
  useOnline.setState({ status: "reconnecting" });
  request({ type: "join", code: saved.code, seat: saved.seat });
}
