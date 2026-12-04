import { useEffect } from "react";
import { useMessages } from "@/i18n";
import { useRoute } from "@/hooks/useRoute";
import { Lobby } from "@/components/lobby/Lobby";
import { CheckersGame } from "@/games/checkers/components/CheckersGame";
import { ConnectGame } from "@/games/connect-four/components/ConnectGame";
import { DartsGame } from "@/games/darts/components/DartsGame";
import { DotsGame } from "@/games/dots-and-boxes/components/DotsGame";
import { HareGame } from "@/games/hare-and-hounds/components/HareGame";
import { MancalaGame } from "@/games/mancala/components/MancalaGame";
import { MemoryGame } from "@/games/memory/components/MemoryGame";
import { preloadSfx } from "@/lib/sound";
import { useSettings } from "@/store/settingsStore";

export function App() {
  const { route, navigate } = useRoute();
  const t = useMessages();
  const locale = useSettings((state) => state.locale);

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

  if (route === "checkers")
    return <CheckersGame onMenu={() => navigate("lobby")} />;
  if (route === "mancala")
    return <MancalaGame onMenu={() => navigate("lobby")} />;
  if (route === "hare-and-hounds")
    return <HareGame onMenu={() => navigate("lobby")} />;
  if (route === "connect-four")
    return <ConnectGame onMenu={() => navigate("lobby")} />;
  if (route === "dots-and-boxes")
    return <DotsGame onMenu={() => navigate("lobby")} />;
  if (route === "memory") return <MemoryGame onMenu={() => navigate("lobby")} />;
  if (route === "darts") return <DartsGame onMenu={() => navigate("lobby")} />;
  return <Lobby onPlay={navigate} />;
}
