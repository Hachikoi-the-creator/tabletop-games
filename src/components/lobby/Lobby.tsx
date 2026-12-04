import { Cat, Crown, Globe, Rabbit, Target } from "lucide-react";
import { RoomBadge } from "@/components/online/RoomBadge";
import { useOnline } from "@/store/onlineStore";
import { Dart } from "@/games/darts/components/Dart";
import { useMessages } from "@/i18n";
import type { Route } from "@/hooks/useRoute";
import { useSettings } from "@/store/settingsStore";
import { Button } from "@/components/ui/Button";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BunnyFace, HoundFace, RoundFace } from "@/components/game/faces";

type LobbyProps = {
  onPlay: (route: Route) => void;
};

const games: {
  route: Route;
  title:
    | "checkers"
    | "mancala"
    | "hare"
    | "connect"
    | "dots"
    | "memory"
    | "darts";
  blurb:
    | "checkersBlurb"
    | "mancalaBlurb"
    | "hareBlurb"
    | "connectBlurb"
    | "dotsBlurb"
    | "memoryBlurb"
    | "dartsBlurb";
}[] = [
  { route: "checkers", title: "checkers", blurb: "checkersBlurb" },
  { route: "mancala", title: "mancala", blurb: "mancalaBlurb" },
  { route: "hare-and-hounds", title: "hare", blurb: "hareBlurb" },
  { route: "connect-four", title: "connect", blurb: "connectBlurb" },
  { route: "dots-and-boxes", title: "dots", blurb: "dotsBlurb" },
  { route: "memory", title: "memory", blurb: "memoryBlurb" },
  { route: "darts", title: "darts", blurb: "dartsBlurb" },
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

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-5xl flex-col gap-8 overflow-hidden px-4 py-8">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="bg-primary/20 animate-drift absolute -top-16 -left-16 size-64 rounded-full blur-3xl" />
        <div className="bg-secondary/20 animate-drift absolute right-0 bottom-0 size-72 rounded-full blur-3xl" />
        <div className="bg-accent/25 animate-drift absolute top-1/3 left-1/2 size-56 rounded-full blur-3xl" />
      </div>
      <header className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl">{t.appName}</h1>
          <p className="text-muted-foreground mt-2 max-w-md text-lg">
            {t.lobby.greeting}
          </p>
          <p className="mt-1 max-w-md">{t.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
              {game.title === "checkers" ? (
                <>
                  <span className="text-primary block size-16">
                    <RoundFace />
                  </span>
                  <span className="text-secondary relative block size-16">
                    <RoundFace />
                    <Crown
                      className="text-accent absolute top-0 left-1/2 size-7 -translate-x-1/2 -translate-y-1"
                      strokeWidth={2.25}
                      aria-hidden
                    />
                  </span>
                </>
              ) : null}
              {game.title === "mancala" ? (
                <span className="flex flex-wrap gap-1.5">
                  {Array.from({ length: 8 }, (_, index) => (
                    <span
                      key={index}
                      className="piece-3d text-accent size-5 rounded-full"
                    />
                  ))}
                </span>
              ) : null}
              {game.title === "connect" ? (
                <span className="flex items-end gap-1.5">
                  {Array.from({ length: 4 }, (_, index) => (
                    <span
                      key={index}
                      className={`${index % 2 === 0 ? "text-primary" : "text-accent"} disc-3d size-8 rounded-full`}
                    />
                  ))}
                </span>
              ) : null}
              {game.title === "dots" ? (
                <span className="flex items-center gap-2">
                  <span className="piece-3d text-foreground size-3 rounded-full" />
                  <span className="bg-primary tile-3d h-1.5 w-10 rounded-full" />
                  <span className="piece-3d text-foreground size-3 rounded-full" />
                  <Cat className="text-primary size-10" aria-hidden />
                </span>
              ) : null}
              {game.title === "memory" ? (
                <>
                  <span className="bg-primary text-primary-foreground tile-3d flex size-16 items-center justify-center rounded-2xl">
                    <Rabbit className="size-8" aria-hidden />
                  </span>
                  <span className="bg-card text-foreground tile-3d flex size-16 items-center justify-center rounded-2xl">
                    <Cat className="size-8" aria-hidden />
                  </span>
                </>
              ) : null}
              {game.title === "darts" ? (
                <span className="relative block size-20">
                  <Target
                    className="text-primary size-20"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                  <Dart
                    tone="secondary"
                    className="absolute top-1/2 left-1/2 h-16 w-3 origin-top -translate-x-1/2 rotate-[-35deg]"
                  />
                </span>
              ) : null}
              {game.title === "hare" ? (
                <>
                  <span className="text-accent block size-16">
                    <BunnyFace />
                  </span>
                  <span className="text-primary block size-16">
                    <HoundFace mark />
                  </span>
                </>
              ) : null}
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
