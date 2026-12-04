import { useState } from "react";
import { Eye, Fish } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { cardId, rankLabel, type Card } from "@/lib/cards";
import { Button } from "@/components/ui/Button";
import { CardStack } from "@/components/game/CardStack";
import { PlayingCard } from "@/components/game/PlayingCard";
import { cardName, rankName } from "@/components/game/cardName";
import { opponent, type Player } from "../logic/engine";
import { useGoFish } from "../store";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type GoFishBoardProps = {
  /** Set online: this device only ever sees its own hand. */
  mySide: Player | null;
};

function Books({ player }: { player: Player }) {
  const books = useGoFish((state) => state.books[player]);
  const t = useMessages();
  const players = usePlayerNames();
  const names: Record<Player, string> = { dark: players.dark, light: players.light };
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="font-display mr-1 text-sm">
        {fill(t.fish.books, { name: names[player], n: books.length })}
      </span>
      {books.map((rank) => (
        <span
          key={rank}
          className="bg-card text-foreground tile-3d font-display animate-pop flex h-8 w-6 items-center justify-center rounded-md text-sm"
          title={fill(t.fish.book, { rank: rankName(t, rank, true) })}
        >
          {rankLabel(rank)}
        </span>
      ))}
    </div>
  );
}

export function GoFishBoard({ mySide }: GoFishBoardProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const hands = useGoFish((state) => state.hands);
  const pond = useGoFish((state) => state.pond);
  const turn = useGoFish((state) => state.turn);
  const winner = useGoFish((state) => state.winner);
  const draw = useGoFish((state) => state.draw);
  const last = useGoFish((state) => state.last);
  const asks = useGoFish((state) => state.asks);
  const ask = useGoFish((state) => state.ask);
  const [shownFor, setShownFor] = useState<Player | null>(null);
  const names: Record<Player, string> = { dark: players.dark, light: players.light };
  const over = Boolean(winner) || draw;
  const near = mySide ?? turn;
  const far = opponent(near);
  const hidden = mySide === null && shownFor !== turn && !over;
  const myTurn = turn === near && !over;
  const fromFor = (card: Card) => {
    if (last?.player !== near) return undefined;
    if (last.fished && cardId(last.fished) === cardId(card)) return { x: "0", y: "-8rem", r: "14deg" };
    if (card.rank === last.rank && last.got > 0) return { x: "0", y: "-14rem", r: "-12deg" };
    return undefined;
  };

  const speech = last
    ? [
        fill(t.fish.asked, { name: names[last.player], rank: rankName(t, last.rank, true) }),
        last.got > 0
          ? fill(t.fish.got, { name: names[opponent(last.player)], n: last.got })
          : last.lucky
            ? `${t.fish.goFish} ${t.fish.lucky}`
            : t.fish.goFish,
      ]
    : null;

  return (
    <div className="bg-secondary surface-raised text-secondary-foreground mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-[2rem] p-4 sm:p-6">
      <div className="flex flex-col items-center gap-2">
        <div
          className="flex justify-center"
          role="img"
          aria-label={fill(t.fish.hand, { name: names[far], n: hands[far].length })}
        >
          {hands[far].map((card, index) => (
            <span key={cardId(card)} className={index === 0 ? "" : "-ml-9 sm:-ml-11"}>
              <PlayingCard className="w-12 sm:w-14" />
            </span>
          ))}
        </div>
        <Books player={far} />
      </div>

      <div className="bg-background/15 hole-3d relative flex min-h-36 items-center justify-center gap-6 rounded-3xl p-4 text-[1.4rem]">
        <CardStack
          count={pond.length}
          label={fill(t.fish.pond, { n: pond.length })}
          className="w-16 sm:w-20"
        >
          <Fish className="text-primary-foreground pointer-events-none absolute -top-3 -left-3 z-10 size-7 -rotate-12" aria-hidden />
        </CardStack>
        {speech ? (
          <div key={asks} className="animate-pop flex max-w-64 flex-col gap-1.5" aria-live="polite">
            <p className="bg-card text-foreground tile-3d rounded-2xl rounded-bl-sm px-3 py-2 text-sm">
              {speech[0]}
            </p>
            <p className={`tile-3d font-display self-end rounded-2xl rounded-br-sm px-3 py-2 text-sm ${last?.got ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"}`}>
              {speech[1]}
            </p>
          </div>
        ) : null}
      </div>

      <div className="relative flex flex-col items-center gap-3">
        <Books player={near} />
        {myTurn && !hidden ? <p className="text-sm">{t.fish.pick}</p> : null}
        <div
          className="flex max-w-full flex-wrap justify-center gap-y-3 pb-1"
          role="group"
          aria-label={fill(t.fish.hand, { name: names[near], n: hands[near].length })}
        >
          {hands[near].map((card, index) => {
            const sameAsPrevious = hands[near][index - 1]?.rank === card.rank;
            return (
              <span key={cardId(card)} className={index === 0 ? "" : sameAsPrevious ? "-ml-10 sm:-ml-12" : "-ml-4 sm:-ml-5"}>
                <PlayingCard
                  card={hidden ? null : card}
                  label={
                    hidden
                      ? t.cards.back
                      : myTurn
                        ? fill(t.fish.ask, { rank: rankName(t, card.rank, true) })
                        : cardName(t, card)
                  }
                  className="w-16 sm:w-20"
                  motion={fromFor(card) ? "deal" : null}
                  from={fromFor(card)}
                  onClick={myTurn && !hidden ? () => ask(card.rank) : undefined}
                />
              </span>
            );
          })}
        </div>
        {hidden ? (
          <div className="bg-card/95 text-foreground tile-3d absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-3xl p-4 text-center backdrop-blur-sm">
            <p className="font-display text-xl">{fill(t.fish.pass, { name: names[turn] })}</p>
            <p className="text-muted-foreground text-sm">{fill(t.fish.passHint, { name: names[turn] })}</p>
            <Button onClick={() => setShownFor(turn)}>
              <Eye className="size-4" aria-hidden />
              {t.fish.show}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
