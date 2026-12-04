import { useEffect, useState } from "react";

export type Route =
  | "lobby"
  | "checkers"
  | "mancala"
  | "hare-and-hounds"
  | "connect-four"
  | "dots-and-boxes"
  | "memory"
  | "darts"
  | "gomoku"
  | "snakes-and-ladders"
  | "chess"
  | "go-fish"
  | "war"
  | "slapjack"
  | "speed";

const routes: Route[] = [
  "checkers",
  "mancala",
  "hare-and-hounds",
  "connect-four",
  "dots-and-boxes",
  "memory",
  "darts",
  "gomoku",
  "snakes-and-ladders",
  "chess",
  "go-fish",
  "war",
  "slapjack",
  "speed",
];

export function isRoute(value: unknown): value is Route {
  return value === "lobby" || routes.includes(value as Route);
}

export function readRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return isRoute(hash) ? hash : "lobby";
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = (next: Route) => {
    const hash = next === "lobby" ? "#/" : `#/${next}`;
    if (window.location.hash === hash) setRoute(next);
    else window.location.hash = hash;
  };

  return { route, navigate };
}
