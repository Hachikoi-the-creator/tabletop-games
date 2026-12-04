import { useEffect, useState } from "react";

export type Route =
  | "lobby"
  | "checkers"
  | "mancala"
  | "hare-and-hounds"
  | "connect-four"
  | "dots-and-boxes"
  | "memory"
  | "darts";

const routes: Route[] = [
  "checkers",
  "mancala",
  "hare-and-hounds",
  "connect-four",
  "dots-and-boxes",
  "memory",
  "darts",
];

export function readRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return routes.includes(hash as Route) ? (hash as Route) : "lobby";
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
