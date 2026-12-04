import { useEffect, useLayoutEffect, useRef } from "react";
import { useMessages } from "@/i18n";
import { isRoute, readRoute, useRoute, type Route } from "@/hooks/useRoute";
import { Home } from "@/components/home/Home";
import { Lobby } from "@/components/lobby/Lobby";
import { CheckersGame } from "@/games/checkers/components/CheckersGame";
import { ConnectGame } from "@/games/connect-four/components/ConnectGame";
import { DartsGame } from "@/games/darts/components/DartsGame";
import { DotsGame } from "@/games/dots-and-boxes/components/DotsGame";
import { HareGame } from "@/games/hare-and-hounds/components/HareGame";
import { MancalaGame } from "@/games/mancala/components/MancalaGame";
import { MemoryGame } from "@/games/memory/components/MemoryGame";
import { GomokuGame } from "@/games/gomoku/components/GomokuGame";
import { SnakesGame } from "@/games/snakes-and-ladders/components/SnakesGame";
import { ChessGame } from "@/games/chess/components/ChessGame";
import { GoFishGame } from "@/games/go-fish/components/GoFishGame";
import { WarGame } from "@/games/war/components/WarGame";
import { SlapjackGame } from "@/games/slapjack/components/SlapjackGame";
import { SpeedGame } from "@/games/speed/components/SpeedGame";
import { preloadSfx } from "@/lib/sound";
import {
  onPeerJoined,
  onPeerPayload,
  sendToPeer,
  useOnline,
} from "@/store/onlineStore";
import { useSettings } from "@/store/settingsStore";

type RoutePayload = { kind: "route"; route: Route };

function isRoutePayload(value: unknown): value is RoutePayload {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { kind?: unknown }).kind === "route" &&
    isRoute((value as { route?: unknown }).route)
  );
}

export function App() {
  const { route, navigate } = useRoute();
  const t = useMessages();
  const locale = useSettings((state) => state.locale);
  const mode = useOnline((state) => state.mode);
  const code = useOnline((state) => state.code);
  const chooseLocal = useOnline((state) => state.chooseLocal);
  const navigateRef = useRef(navigate);

  useLayoutEffect(() => {
    navigateRef.current = navigate;
  });

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.appName;
  }, [locale, t.appName]);

  useEffect(() => {
    const warm = () => void preloadSfx();
    window.addEventListener("pointerdown", warm, { once: true });
    window.addEventListener("keydown", warm, { once: true });
    return () => {
      window.removeEventListener("pointerdown", warm);
      window.removeEventListener("keydown", warm);
    };
  }, []);

  useEffect(() => {
    if (readRoute() !== "lobby" && useOnline.getState().mode === "choose")
      chooseLocal();
  }, [chooseLocal]);

  useEffect(() => {
    const stopPayloads = onPeerPayload((payload) => {
      if (isRoutePayload(payload)) navigateRef.current(payload.route);
    });
    const stopJoins = onPeerJoined(() =>
      sendToPeer({ kind: "route", route: readRoute() }),
    );
    return () => {
      stopPayloads();
      stopJoins();
    };
  }, []);

  const go = (next: Route) => {
    navigate(next);
    if (mode === "online" && code !== null)
      sendToPeer({ kind: "route", route: next });
  };
  const menu = () => go("lobby");

  if (route === "checkers") return <CheckersGame onMenu={menu} />;
  if (route === "mancala") return <MancalaGame onMenu={menu} />;
  if (route === "hare-and-hounds") return <HareGame onMenu={menu} />;
  if (route === "connect-four") return <ConnectGame onMenu={menu} />;
  if (route === "dots-and-boxes") return <DotsGame onMenu={menu} />;
  if (route === "memory") return <MemoryGame onMenu={menu} />;
  if (route === "darts") return <DartsGame onMenu={menu} />;
  if (route === "gomoku") return <GomokuGame onMenu={menu} />;
  if (route === "snakes-and-ladders") return <SnakesGame onMenu={menu} />;
  if (route === "chess") return <ChessGame onMenu={menu} />;
  if (route === "go-fish") return <GoFishGame onMenu={menu} />;
  if (route === "war") return <WarGame onMenu={menu} />;
  if (route === "slapjack") return <SlapjackGame onMenu={menu} />;
  if (route === "speed") return <SpeedGame onMenu={menu} />;
  if (mode === "choose" || (mode === "online" && code === null))
    return <Home />;
  return <Lobby onPlay={go} />;
}
