export type Player = "dark" | "light";

/** Each name is also a picture in `public/images/memory/<name>.png`. */
export const ICONS = [
  "giraffe",
  "penguin",
  "panda",
  "parrot",
  "pig",
  "frog",
  "hippo",
  "monkey",
] as const;

export type IconName = (typeof ICONS)[number];

export type Card = {
  icon: IconName;
  up: boolean;
  matched: boolean;
};

export type MemoryCore = {
  cards: Card[];
  turn: Player;
  winner: Player | null;
  draw: boolean;
  scores: Record<Player, number>;
  open: number[];
  last: { indexes: number[]; matched: boolean } | null;
};

export type MemoryLogEntry = {
  player: Player;
  index: number;
  matched: boolean | null;
};

export type MemoryState = MemoryCore & {
  past: MemoryCore[];
  log: MemoryLogEntry[];
};

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

function shuffledDeck() {
  const deck: IconName[] = [...ICONS, ...ICONS];
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = deck[index];
    const other = deck[swap];
    if (current === undefined || other === undefined) continue;
    deck[index] = other;
    deck[swap] = current;
  }
  return deck;
}

function cloneCards(cards: Card[]) {
  return cards.map((card) => ({ ...card }));
}

function coreOf(state: MemoryState): MemoryCore {
  return {
    cards: cloneCards(state.cards),
    turn: state.turn,
    winner: state.winner,
    draw: state.draw,
    scores: { ...state.scores },
    open: [...state.open],
    last: state.last
      ? { indexes: [...state.last.indexes], matched: state.last.matched }
      : null,
  };
}

export function createMemory(
  first: Player = "dark",
  order?: readonly IconName[],
): MemoryState {
  const icons =
    order && order.length === ICONS.length * 2 ? [...order] : shuffledDeck();
  return {
    cards: icons.map((icon) => ({ icon, up: false, matched: false })),
    turn: first,
    winner: null,
    draw: false,
    scores: { dark: 0, light: 0 },
    open: [],
    last: null,
    past: [],
    log: [],
  };
}

export function flipCard(state: MemoryState, index: number): MemoryState {
  if (state.winner || state.draw || state.open.length >= 2) return state;
  const card = state.cards[index];
  if (!card || card.up || card.matched) return state;
  return {
    ...state,
    cards: state.cards.map((item, itemIndex) =>
      itemIndex === index ? { ...item, up: true } : item,
    ),
    open: [...state.open, index],
    last: null,
    past: [...state.past, coreOf(state)],
    log: [...state.log, { player: state.turn, index, matched: null }],
  };
}

export function resolveMemory(state: MemoryState): MemoryState {
  if (state.open.length !== 2) return state;
  const first = state.open[0];
  const second = state.open[1];
  if (first === undefined || second === undefined) return state;
  const left = state.cards[first];
  const right = state.cards[second];
  if (!left || !right) return state;
  const matched = left.icon === right.icon;
  const cards = state.cards.map((card, index) => {
    if (index !== first && index !== second) return card;
    return matched
      ? { ...card, up: true, matched: true }
      : { ...card, up: false, matched: false };
  });
  const scores = matched
    ? { ...state.scores, [state.turn]: state.scores[state.turn] + 1 }
    : state.scores;
  const done = scores.dark + scores.light === ICONS.length;
  const draw = done && scores.dark === scores.light;
  const winner =
    done && !draw ? (scores.dark > scores.light ? "dark" : "light") : null;
  return {
    cards,
    turn: matched && !done ? state.turn : opponent(state.turn),
    winner,
    draw,
    scores,
    open: [],
    last: { indexes: [first, second], matched },
    past: [...state.past, coreOf(state)],
    log: state.log.map((entry, index) =>
      index === state.log.length - 1 ? { ...entry, matched } : entry,
    ),
  };
}

export function undoMemory(state: MemoryState): MemoryState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return {
    cards: cloneCards(previous.cards),
    turn: previous.turn,
    winner: previous.winner,
    draw: previous.draw,
    scores: { ...previous.scores },
    open: [...previous.open],
    last: previous.last
      ? { indexes: [...previous.last.indexes], matched: previous.last.matched }
      : null,
    past: state.past.slice(0, -1),
    log: state.log.slice(0, -1),
  };
}
