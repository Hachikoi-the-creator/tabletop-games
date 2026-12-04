import { Globe, Users } from "lucide-react";
import { RoomBadge } from "@/components/online/RoomBadge";
import { useOnline } from "@/store/onlineStore";
import { useMessages, type Messages } from "@/i18n";
import type { Route } from "@/hooks/useRoute";
import { useSettings } from "@/store/settingsStore";
import { Button } from "@/components/ui/Button";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Scoreboard } from "@/components/game/Scoreboard";
import { GameArt } from "./GameArt";

type LobbyProps = {
  onPlay: (route: Route) => void;
};

type LobbyKey = keyof Messages["lobby"];

const games: { route: Exclude<Route, "lobby">; title: LobbyKey; blurb: LobbyKey }[] = [
  { route: "checkers", title: "checkers", blurb: "checkersBlurb" },
  { route: "chess", title: "chess", blurb: "chessBlurb" },
  { route: "mancala", title: "mancala", blurb: "mancalaBlurb" },
  { route: "hare-and-hounds", title: "hare", blurb: "hareBlurb" },
  { route: "connect-four", title: "connect", blurb: "connectBlurb" },
  { route: "gomoku", title: "gomoku", blurb: "gomokuBlurb" },
  { route: "dots-and-boxes", title: "dots", blurb: "dotsBlurb" },
  { route: "snakes-and-ladders", title: "snakes", blurb: "snakesBlurb" },
  { route: "memory", title: "memory", blurb: "memoryBlurb" },
  { route: "darts", title: "darts", blurb: "dartsBlurb" },
  { route: "go-fish", title: "fish", blurb: "fishBlurb" },
  { route: "war", title: "war", blurb: "warBlurb" },
  { route: "slapjack", title: "slapjack", blurb: "slapjackBlurb" },
  { route: "speed", title: "speed", blurb: "speedBlurb" },
];

export function Lobby({ onPlay }: LobbyProps) {
  const t = useMessages();
  const sfx = useSettings((state) => state.sfx);
  const toggleSfx = useSettings((state) => state.toggleSfx);
  const online = useOnline(
    (state) => state.mode === "online" && state.code !== null,
  );
  const peer = useOnline((state) => state.peer);
  const chooseOnline = useOnline((state) => state.chooseOnline);
  const backHome = useOnline((state) => state.backHome);

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-5xl flex-col gap-8 overflow-clip px-4 py-8">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="bg-primary/20 animate-drift absolute -top-16 -left-16 size-64 rounded-full blur-3xl" />
        <div className="bg-secondary/20 animate-drift absolute right-0 bottom-0 size-72 rounded-full blur-3xl" />
        <div className="bg-accent/25 animate-drift absolute top-1/3 left-1/2 size-56 rounded-full blur-3xl" />
      </div>
      <header className="bg-background/85 sticky top-0 z-30 -mx-4 flex flex-wrap items-end justify-between gap-4 px-4 py-2 backdrop-blur">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl">{t.appName}</h1>
          <p className="text-muted-foreground mt-2 max-w-md text-lg">
            {t.lobby.greeting}
          </p>
          <p className="mt-1 max-w-md">{t.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Scoreboard />
          <LanguageToggle />
          <ThemeToggle />
          <Button
            variant={sfx ? "secondary" : "ghost"}
            aria-pressed={sfx}
            onClick={toggleSfx}
          >
            {t.sound}
          </Button>
        </div>
      </header>
      <div className="relative flex flex-col gap-2">
        {online ? (
          <>
            <RoomBadge />
            {!peer ? (
              <p className="text-muted-foreground text-sm">{t.online.share}</p>
            ) : null}
          </>
        ) : (
          <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-sm">
            <span>{t.online.localMode}</span>
            <Button variant="ghost" onClick={chooseOnline}>
              <Globe className="size-4" aria-hidden />
              {t.online.playOnline}
            </Button>
            <Button variant="ghost" onClick={backHome}>
              <Users className="size-4" aria-hidden />
              {t.names.change}
            </Button>
          </div>
        )}
      </div>
      <div className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <button
            key={game.route}
            type="button"
            onClick={() => onPlay(game.route)}
            className="bg-card surface-raised focus-visible:ring-accent flex flex-col gap-4 rounded-3xl p-5 text-left transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:outline-none"
          >
            <div className="flex h-24 items-end gap-2">
              <GameArt route={game.route} />
            </div>
            <div>
              <h2 className="font-display text-2xl">{t.lobby[game.title]}</h2>
              <p className="text-muted-foreground mt-1">
                {t.lobby[game.blurb]}
              </p>
            </div>
            <span className="font-display text-primary text-sm">
              {t.lobby.play}
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}
