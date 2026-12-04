import type { StoreApi } from "zustand";
import type { Seat } from "@/lib/net/protocol";
import {
  onPeerJoined,
  onPeerPayload,
  onlineSeat,
  sendToPeer,
  useOnline,
} from "@/store/onlineStore";

type Data = Record<string, unknown>;
type Method = (...args: never[]) => unknown;

type MethodKeys<S> = {
  [K in keyof S]: S[K] extends Method ? K : never;
}[keyof S] &
  string;

export type GamePayload =
  | {
      kind: "action";
      game: string;
      name: string;
      args: unknown[];
      before: Data;
    }
  | { kind: "snapshot"; game: string; state: Data }
  | { kind: "request"; game: string; name: string; args: unknown[] };

type SyncConfig<S extends object, Side extends string> = {
  /** Room-wide id, also the route name. */
  game: string;
  store: StoreApi<S>;
  /** Which side plays seat 0 and seat 1. */
  sides: readonly [Side, Side];
  /** Whose move it is. Needed only when `gated` is used. */
  turn?: (state: S) => Side;
  /** Replayed on the other device, so its animations run too. */
  actions: MethodKeys<S>[];
  /** Only the player whose turn it is may call these. */
  gated?: MethodKeys<S>[];
  /** Their first argument is the side acting, and each device may only act for its own side. */
  actors?: MethodKeys<S>[];
  /**
   * For games where both players act at once. The guest sends its actions to
   * the host, who applies everything in one order, so simultaneous moves
   * cannot leave the two tables different.
   */
  hostAuthority?: boolean;
  /** These use randomness, so the result is sent instead of replayed. Only the room host may call them. */
  snapshots?: MethodKeys<S>[];
  /** View settings each device keeps for itself. */
  local?: (keyof S & string)[];
};

type Bound = {
  apply: (payload: GamePayload) => void;
  share: () => void;
};

const games = new Map<string, Bound>();

function isRecord(value: unknown): value is Data {
  return typeof value === "object" && value !== null;
}

function isGamePayload(value: unknown): value is GamePayload {
  if (!isRecord(value) || typeof value.game !== "string") return false;
  if (value.kind === "snapshot") return isRecord(value.state);
  if (value.kind === "request")
    return typeof value.name === "string" && Array.isArray(value.args);
  return (
    value.kind === "action" &&
    typeof value.name === "string" &&
    Array.isArray(value.args) &&
    isRecord(value.before)
  );
}

function dataOf(state: object, local: string[]): Data {
  return Object.fromEntries(
    Object.entries(state).filter(
      ([key, value]) => typeof value !== "function" && !local.includes(key),
    ),
  );
}

function clean(data: Data, state: object, local: string[]): Data {
  const keys = new Set(Object.keys(dataOf(state, local)));
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => keys.has(key)),
  );
}

/**
 * Makes a game store playable across two devices. Each wrapped action runs
 * locally and is sent with the state it started from, so the other device
 * replays it from the same position and shows the same animation.
 */
export function bindOnline<S extends object, Side extends string>(
  config: SyncConfig<S, Side>,
) {
  const { game, store, sides, turn } = config;
  const local = (config.local ?? []) as string[];
  const gated = (config.gated ?? []) as string[];
  const actors = (config.actors ?? []) as string[];
  const snapshots = (config.snapshots ?? []) as string[];
  const hostAuthority = config.hostAuthority ?? false;
  const names = [...config.actions, ...(config.snapshots ?? [])] as string[];
  const originals = new Map<string, (...args: unknown[]) => unknown>();
  const initial = store.getState() as Data;

  const allowed = (name: string, seat: Seat, args: unknown[]) => {
    if (gated.includes(name) && turn?.(store.getState()) !== sides[seat])
      return false;
    if (actors.includes(name) && args[0] !== sides[seat]) return false;
    return true;
  };

  const perform = (name: string, seat: Seat, args: unknown[]) => {
    const run = originals.get(name);
    if (!run || !allowed(name, seat, args)) return undefined;
    const current = store.getState();
    const before = dataOf(current, local);
    const result = run(...args);
    const after = store.getState();
    if (after === current) return result;
    if (snapshots.includes(name))
      sendToPeer({ kind: "snapshot", game, state: dataOf(after, local) });
    else sendToPeer({ kind: "action", game, name, args, before });
    return result;
  };

  for (const name of names) {
    const original = initial[name];
    if (typeof original !== "function") continue;
    const run = original as (...args: unknown[]) => unknown;
    originals.set(name, run);
    const wrapped = (...args: unknown[]) => {
      const seat = onlineSeat();
      if (seat === null) return run(...args);
      if (snapshots.includes(name) && seat !== 0) return;
      if (hostAuthority && seat !== 0 && !snapshots.includes(name)) {
        if (allowed(name, seat, args))
          sendToPeer({ kind: "request", game, name, args });
        return;
      }
      return perform(name, seat, args);
    };
    store.setState({ [name]: wrapped } as Partial<S>);
  }

  games.set(game, {
    apply: (payload) => {
      const state = store.getState();
      if (payload.kind === "snapshot") {
        store.setState(clean(payload.state, state, local) as Partial<S>);
        return;
      }
      if (payload.kind === "request") {
        if (!hostAuthority || onlineSeat() !== 0) return;
        if (snapshots.includes(payload.name)) return;
        perform(payload.name, 1, payload.args);
        return;
      }
      const run = originals.get(payload.name);
      if (!run || snapshots.includes(payload.name)) return;
      store.setState(clean(payload.before, state, local) as Partial<S>);
      run(...payload.args);
    },
    share: () =>
      sendToPeer({
        kind: "snapshot",
        game,
        state: dataOf(store.getState(), local),
      }),
  });
}

/** Sends every game's table to a friend who just arrived. */
export function shareAllGames() {
  for (const bound of games.values()) bound.share();
}

export function applyGamePayload(payload: unknown) {
  if (!isGamePayload(payload)) return false;
  games.get(payload.game)?.apply(payload);
  return true;
}

if (typeof window !== "undefined") {
  onPeerPayload(applyGamePayload);
  onPeerJoined(() => {
    if (useOnline.getState().code !== null) shareAllGames();
  });
}
