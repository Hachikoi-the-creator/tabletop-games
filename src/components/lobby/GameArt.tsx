import { Cat, Crown, Fish, Hand, Rabbit, Swords, Target, Worm, Zap } from "lucide-react";
import type { Route } from "@/hooks/useRoute";
import { Dart } from "@/games/darts/components/Dart";
import { ChessPiece } from "@/games/chess/components/ChessPiece";
import { BunnyFace, HoundFace, RoundFace } from "@/components/game/faces";
import { Die } from "@/components/game/Die";
import { PlayingCard } from "@/components/game/PlayingCard";

/** The little scene on each lobby card. */
export function GameArt({ route }: { route: Exclude<Route, "lobby"> }) {
  switch (route) {
    case "checkers":
      return (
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
      );
    case "mancala":
      return (
        <span className="flex flex-wrap gap-1.5">
          {Array.from({ length: 8 }, (_, index) => (
            <span key={index} className="piece-3d text-accent size-5 rounded-full" />
          ))}
        </span>
      );
    case "hare-and-hounds":
      return (
        <>
          <span className="text-accent block size-16">
            <BunnyFace />
          </span>
          <span className="text-primary block size-16">
            <HoundFace mark />
          </span>
        </>
      );
    case "connect-four":
      return (
        <span className="flex items-end gap-1.5">
          {Array.from({ length: 4 }, (_, index) => (
            <span
              key={index}
              className={`${index % 2 === 0 ? "text-primary" : "text-accent"} disc-3d size-8 rounded-full`}
            />
          ))}
        </span>
      );
    case "dots-and-boxes":
      return (
        <span className="flex items-center gap-2">
          <span className="piece-3d text-foreground size-3 rounded-full" />
          <span className="bg-primary tile-3d h-1.5 w-10 rounded-full" />
          <span className="piece-3d text-foreground size-3 rounded-full" />
          <Cat className="text-primary size-10" aria-hidden />
        </span>
      );
    case "memory":
      return (
        <>
          <span className="bg-primary text-primary-foreground tile-3d flex size-16 items-center justify-center rounded-2xl">
            <Rabbit className="size-8" aria-hidden />
          </span>
          <span className="bg-card text-foreground tile-3d flex size-16 items-center justify-center rounded-2xl">
            <Cat className="size-8" aria-hidden />
          </span>
        </>
      );
    case "darts":
      return (
        <span className="relative block size-20">
          <Target className="text-primary size-20" strokeWidth={2.25} aria-hidden />
          <Dart
            tone="secondary"
            className="absolute top-1/2 left-1/2 h-16 w-3 origin-top -translate-x-1/2 rotate-[-35deg]"
          />
        </span>
      );
    case "gomoku":
      return (
        <span className="bg-accent tile-3d flex items-center gap-1 rounded-xl p-2">
          {Array.from({ length: 5 }, (_, index) => (
            <span
              key={index}
              className={`piece-3d size-6 rounded-full ${index === 2 ? "text-secondary" : "text-primary"}`}
            />
          ))}
        </span>
      );
    case "snakes-and-ladders":
      return (
        <span className="flex items-end gap-3">
          <Die value={5} rollId={0} className="size-14" />
          <Worm className="text-secondary size-14" strokeWidth={2.25} aria-hidden />
        </span>
      );
    case "chess":
      return (
        <span className="flex items-end gap-1">
          <ChessPiece type="knight" player="light" className="size-16" />
          <ChessPiece type="queen" player="dark" className="size-20" />
        </span>
      );
    case "go-fish":
      return (
        <span className="relative flex items-end">
          <PlayingCard card={{ rank: 7, suit: "hearts" }} className="w-12 -rotate-12" />
          <PlayingCard card={{ rank: 7, suit: "clubs" }} className="-ml-5 w-12 rotate-6" />
          <Fish className="text-primary ml-1 size-10" aria-hidden />
        </span>
      );
    case "war":
      return (
        <span className="flex items-end">
          <PlayingCard card={{ rank: 1, suit: "spades" }} className="w-12 -rotate-12" />
          <Swords className="text-primary mx-1 size-8" aria-hidden />
          <PlayingCard card={{ rank: 13, suit: "diamonds" }} className="w-12 rotate-12" />
        </span>
      );
    case "slapjack":
      return (
        <span className="relative flex items-end">
          <PlayingCard card={{ rank: 11, suit: "hearts" }} className="w-14 -rotate-6" />
          <Hand
            className="text-secondary absolute -top-1 left-6 size-12 rotate-12 drop-shadow-[0_4px_3px_color-mix(in_oklab,var(--shade)_40%,transparent)]"
            fill="currentColor"
            style={{ stroke: "color-mix(in oklab, currentColor, var(--shade) 50%)" }}
            aria-hidden
          />
        </span>
      );
    case "speed":
      return (
        <span className="flex items-end gap-1">
          <PlayingCard card={{ rank: 5, suit: "clubs" }} className="w-11 -rotate-6" />
          <PlayingCard card={{ rank: 6, suit: "hearts" }} className="w-11 rotate-3" />
          <Zap className="text-accent size-10" fill="currentColor" aria-hidden />
        </span>
      );
  }
}
