import { fill, type Messages } from "@/i18n";
import type { Card, Rank } from "@/lib/cards";

export function cardName(t: Messages, card: Card) {
  return fill(t.cards.name, {
    rank: t.cards.ranks[card.rank - 1] ?? String(card.rank),
    suit: t.cards.suits[card.suit],
  });
}

export function rankName(t: Messages, rank: Rank, plural = false) {
  const list = plural ? t.cards.plural : t.cards.ranks;
  return list[rank - 1] ?? String(rank);
}
