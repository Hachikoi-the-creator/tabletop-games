import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocketServer, type WebSocket } from "ws";
import { MULTIPLAYER_PATH } from "../src/lib/net/protocol.ts";
import { RoomHub, type Peer } from "./rooms.ts";

const HEARTBEAT_MS = 25_000;
const MAX_MESSAGE_BYTES = 1024 * 1024;

/** Serves multiplayer rooms on `MULTIPLAYER_PATH` of an existing HTTP server, leaving other upgrades (like Vite's HMR) alone. */
export function attachMultiplayer(server: Server) {
  const hub = new RoomHub();
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_MESSAGE_BYTES,
  });
  const alive = new WeakMap<WebSocket, boolean>();

  const onUpgrade = (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    if (path !== MULTIPLAYER_PATH) return;
    sockets.handleUpgrade(request, socket, head, (ws) => {
      sockets.emit("connection", ws, request);
    });
  };

  sockets.on("connection", (ws: WebSocket) => {
    const peer: Peer = {
      send: (data) => {
        if (ws.readyState === ws.OPEN) ws.send(data);
      },
    };
    alive.set(ws, true);
    ws.on("pong", () => alive.set(ws, true));
    ws.on("message", (data, isBinary) => {
      if (isBinary) return;
      hub.handle(peer, data.toString());
    });
    ws.on("close", () => hub.leave(peer));
    ws.on("error", () => ws.terminate());
  });

  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!alive.get(ws)) {
        ws.terminate();
        continue;
      }
      alive.set(ws, false);
      ws.ping();
    }
    hub.sweep();
  }, HEARTBEAT_MS);
  heartbeat.unref();

  server.on("upgrade", onUpgrade);

  return () => {
    clearInterval(heartbeat);
    server.off("upgrade", onUpgrade);
    for (const ws of sockets.clients) ws.terminate();
    sockets.close();
  };
}
