/** Pebble plays the light pieces and moves first. Berry plays the dark pieces. */
export type Player = "dark" | "light";
export type PieceType = "king" | "queen" | "rook" | "bishop" | "knight" | "pawn";
export type Promotion = "queen" | "rook" | "bishop" | "knight";
export type Piece = { player: Player; type: PieceType };
export type Square = { row: number; col: number };
export type Board = (Piece | null)[][];
export type ChessMove = { from: Square; to: Square; promotion?: Promotion };
export type DrawReason = "stalemate" | "repetition" | "fifty" | "material";
type Castling = Record<Player, { king: boolean; queen: boolean }>;

export type MoveRecord = {
  move: ChessMove;
  player: Player;
  piece: PieceType;
  captured: PieceType | null;
  castle: "king" | "queen" | null;
  enPassant: boolean;
  san: string;
};

export type ChessState = {
  /** Row 0 is the eighth rank, at the dark side. */
  board: Board;
  turn: Player;
  castling: Castling;
  /** The square a pawn just skipped over with a double step, open to an en passant capture. */
  enPassant: Square | null;
  /** Moves since the last capture or pawn move, counted per player move. */
  halfmove: number;
  check: boolean;
  winner: Player | null;
  draw: DrawReason | null;
  moves: MoveRecord[];
  /** How many times each position has come up, for the threefold repetition draw. */
  seen: Record<string, number>;
};

export const PROMOTIONS: readonly Promotion[] = ["queen", "rook", "bishop", "knight"];

const BACK_RANK: PieceType[] = [
  "rook",
  "knight",
  "bishop",
  "queen",
  "king",
  "bishop",
  "knight",
  "rook",
];

const LETTERS: Record<PieceType, string> = {
  king: "K",
  queen: "Q",
  rook: "R",
  bishop: "B",
  knight: "N",
  pawn: "",
};

const KNIGHT_STEPS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
] as const;
const KING_STEPS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
] as const;
const ROOK_LINES = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const BISHOP_LINES = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

function forward(player: Player) {
  return player === "light" ? -1 : 1;
}

function homeRow(player: Player) {
  return player === "light" ? 7 : 0;
}

export function squareName({ row, col }: Square) {
  return `${"abcdefgh"[col] ?? "?"}${8 - row}`;
}

export function sameSquare(a: Square, b: Square) {
  return a.row === b.row && a.col === b.col;
}

function inside(row: number, col: number) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function pieceAt(board: Board, { row, col }: Square) {
  return board[row]?.[col] ?? null;
}

function startingBoard(): Board {
  return Array.from({ length: 8 }, (_, row) =>
    Array.from({ length: 8 }, (_, col): Piece | null => {
      const player: Player = row < 2 ? "dark" : "light";
      if (row === 0 || row === 7) return { player, type: BACK_RANK[col] ?? "pawn" };
      if (row === 1 || row === 6) return { player, type: "pawn" };
      return null;
    }),
  );
}

function positionKey(state: Pick<ChessState, "board" | "turn" | "castling" | "enPassant">) {
  const cells = state.board
    .map((line) =>
      line
        .map((piece) => {
          if (!piece) return ".";
          const letter = LETTERS[piece.type] || "P";
          return piece.player === "light" ? letter : letter.toLowerCase();
        })
        .join(""),
    )
    .join("/");
  const rights = (["light", "dark"] as const)
    .map((player) => `${state.castling[player].king ? "k" : ""}${state.castling[player].queen ? "q" : ""}`)
    .join("|");
  const passant = state.enPassant ? squareName(state.enPassant) : "-";
  return `${cells} ${state.turn} ${rights} ${passant}`;
}

export function createChess(): ChessState {
  const base = {
    board: startingBoard(),
    turn: "light" as Player,
    castling: {
      light: { king: true, queen: true },
      dark: { king: true, queen: true },
    },
    enPassant: null,
  };
  return {
    ...base,
    halfmove: 0,
    check: false,
    winner: null,
    draw: null,
    moves: [],
    seen: { [positionKey(base)]: 1 },
  };
}

/** True when any piece of `by` could capture on this square. */
export function isAttacked(board: Board, square: Square, by: Player) {
  const { row, col } = square;
  const pawnRow = row - forward(by);
  for (const dc of [-1, 1]) {
    const piece = board[pawnRow]?.[col + dc];
    if (piece?.player === by && piece.type === "pawn") return true;
  }
  for (const [dr, dc] of KNIGHT_STEPS) {
    const piece = board[row + dr]?.[col + dc];
    if (piece?.player === by && piece.type === "knight") return true;
  }
  for (const [dr, dc] of KING_STEPS) {
    const piece = board[row + dr]?.[col + dc];
    if (piece?.player === by && piece.type === "king") return true;
  }
  const lines = [
    { steps: ROOK_LINES, types: ["rook", "queen"] },
    { steps: BISHOP_LINES, types: ["bishop", "queen"] },
  ];
  for (const { steps, types } of lines) {
    for (const [dr, dc] of steps) {
      let r = row + dr;
      let c = col + dc;
      while (inside(r, c)) {
        const piece = board[r]?.[c];
        if (piece) {
          if (piece.player === by && types.includes(piece.type)) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }
  }
  return false;
}

function findKing(board: Board, player: Player): Square | null {
  for (let row = 0; row < 8; row += 1)
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row]?.[col];
      if (piece?.player === player && piece.type === "king") return { row, col };
    }
  return null;
}

export function inCheck(board: Board, player: Player) {
  const king = findKing(board, player);
  return king ? isAttacked(board, king, opponent(player)) : false;
}

function pseudoMoves(state: ChessState, from: Square): ChessMove[] {
  const { board } = state;
  const piece = pieceAt(board, from);
  if (!piece) return [];
  const { player, type } = piece;
  const moves: ChessMove[] = [];
  const add = (row: number, col: number) => {
    const to = { row, col };
    if (type === "pawn" && row === homeRow(opponent(player)))
      for (const promotion of PROMOTIONS) moves.push({ from, to, promotion });
    else moves.push({ from, to });
  };
  const open = (row: number, col: number) => inside(row, col) && !board[row]?.[col];
  const rival = (row: number, col: number) => {
    const target = board[row]?.[col];
    return Boolean(target && target.player !== player);
  };

  if (type === "pawn") {
    const dir = forward(player);
    const one = from.row + dir;
    if (open(one, from.col)) {
      add(one, from.col);
      const two = from.row + dir * 2;
      if (from.row === homeRow(player) + dir && open(two, from.col)) add(two, from.col);
    }
    for (const dc of [-1, 1]) {
      const col = from.col + dc;
      const passant = state.enPassant && sameSquare(state.enPassant, { row: one, col });
      if (rival(one, col) || passant) add(one, col);
    }
    return moves;
  }

  if (type === "knight" || type === "king") {
    for (const [dr, dc] of type === "knight" ? KNIGHT_STEPS : KING_STEPS) {
      const row = from.row + dr;
      const col = from.col + dc;
      if (open(row, col) || rival(row, col)) add(row, col);
    }
    if (type === "king") moves.push(...castleMoves(state, from, player));
    return moves;
  }

  const lines =
    type === "rook" ? ROOK_LINES : type === "bishop" ? BISHOP_LINES : [...ROOK_LINES, ...BISHOP_LINES];
  for (const [dr, dc] of lines) {
    let row = from.row + dr;
    let col = from.col + dc;
    while (inside(row, col)) {
      if (open(row, col)) add(row, col);
      else {
        if (rival(row, col)) add(row, col);
        break;
      }
      row += dr;
      col += dc;
    }
  }
  return moves;
}

function castleMoves(state: ChessState, from: Square, player: Player): ChessMove[] {
  const row = homeRow(player);
  if (from.row !== row || from.col !== 4) return [];
  const enemy = opponent(player);
  const { board } = state;
  if (isAttacked(board, from, enemy)) return [];
  const moves: ChessMove[] = [];
  const empty = (cols: number[]) => cols.every((col) => !board[row]?.[col]);
  const safe = (cols: number[]) => cols.every((col) => !isAttacked(board, { row, col }, enemy));
  const rook = (col: number) => {
    const piece = board[row]?.[col];
    return piece?.player === player && piece.type === "rook";
  };
  if (state.castling[player].king && rook(7) && empty([5, 6]) && safe([5, 6]))
    moves.push({ from, to: { row, col: 6 } });
  if (state.castling[player].queen && rook(0) && empty([1, 2, 3]) && safe([2, 3]))
    moves.push({ from, to: { row, col: 2 } });
  return moves;
}

type Applied = {
  board: Board;
  captured: PieceType | null;
  castle: "king" | "queen" | null;
  enPassant: boolean;
};

/** Moves the pieces without checking whether the move is legal. */
function applyBoard(state: ChessState, move: ChessMove): Applied {
  const board = state.board.map((line) => line.slice());
  const piece = pieceAt(board, move.from);
  if (!piece) return { board, captured: null, castle: null, enPassant: false };
  let captured = pieceAt(board, move.to)?.type ?? null;
  let enPassant = false;
  let castle: Applied["castle"] = null;
  const fromRow = board[move.from.row];
  const toRow = board[move.to.row];
  if (!fromRow || !toRow) return { board, captured: null, castle: null, enPassant: false };
  fromRow[move.from.col] = null;
  if (
    piece.type === "pawn" &&
    move.from.col !== move.to.col &&
    !captured &&
    state.enPassant &&
    sameSquare(state.enPassant, move.to)
  ) {
    const passedRow = board[move.from.row];
    if (passedRow) passedRow[move.to.col] = null;
    captured = "pawn";
    enPassant = true;
  }
  if (piece.type === "king" && Math.abs(move.to.col - move.from.col) === 2) {
    castle = move.to.col === 6 ? "king" : "queen";
    const rookFrom = castle === "king" ? 7 : 0;
    const rookTo = castle === "king" ? 5 : 3;
    toRow[rookTo] = toRow[rookFrom] ?? null;
    toRow[rookFrom] = null;
  }
  const promoted = piece.type === "pawn" && move.to.row === homeRow(opponent(piece.player));
  toRow[move.to.col] = promoted
    ? { player: piece.player, type: move.promotion ?? "queen" }
    : piece;
  return { board, captured, castle, enPassant };
}

export function legalMovesFrom(state: ChessState, from: Square): ChessMove[] {
  if (state.winner || state.draw) return [];
  const piece = pieceAt(state.board, from);
  if (!piece || piece.player !== state.turn) return [];
  return pseudoMoves(state, from).filter(
    (move) => !inCheck(applyBoard(state, move).board, piece.player),
  );
}

export function legalMoves(state: ChessState): ChessMove[] {
  const moves: ChessMove[] = [];
  for (let row = 0; row < 8; row += 1)
    for (let col = 0; col < 8; col += 1) moves.push(...legalMovesFrom(state, { row, col }));
  return moves;
}

function insufficientMaterial(board: Board) {
  const others: { piece: Piece; square: Square }[] = [];
  board.forEach((line, row) =>
    line.forEach((piece, col) => {
      if (piece && piece.type !== "king") others.push({ piece, square: { row, col } });
    }),
  );
  if (others.length === 0) return true;
  if (others.length === 1)
    return others[0]?.piece.type === "bishop" || others[0]?.piece.type === "knight";
  if (others.every(({ piece }) => piece.type === "bishop")) {
    const shades = new Set(others.map(({ square }) => (square.row + square.col) % 2));
    return shades.size === 1;
  }
  return false;
}

function sanFor(state: ChessState, move: ChessMove, applied: Applied) {
  const piece = pieceAt(state.board, move.from);
  if (!piece) return "";
  if (applied.castle) return applied.castle === "king" ? "O-O" : "O-O-O";
  const target = squareName(move.to);
  const takes = applied.captured ? "x" : "";
  if (piece.type === "pawn") {
    const file = takes ? (squareName(move.from)[0] ?? "") : "";
    const promotion = move.promotion ? `=${LETTERS[move.promotion]}` : "";
    return `${file}${takes}${target}${promotion}`;
  }
  const rivals = legalMoves(state).filter((other) => {
    if (sameSquare(other.from, move.from) || !sameSquare(other.to, move.to)) return false;
    return pieceAt(state.board, other.from)?.type === piece.type;
  });
  let hint = "";
  if (rivals.length > 0) {
    const name = squareName(move.from);
    if (rivals.every((other) => other.from.col !== move.from.col)) hint = name[0] ?? "";
    else if (rivals.every((other) => other.from.row !== move.from.row)) hint = name[1] ?? "";
    else hint = name;
  }
  return `${LETTERS[piece.type]}${hint}${takes}${target}`;
}

function matches(candidate: ChessMove, move: ChessMove) {
  return (
    sameSquare(candidate.from, move.from) &&
    sameSquare(candidate.to, move.to) &&
    (candidate.promotion ?? null) === (move.promotion ?? (candidate.promotion ? "queen" : null))
  );
}

function nextCastling(state: ChessState, move: ChessMove, piece: Piece): Castling {
  const castling: Castling = {
    light: { ...state.castling.light },
    dark: { ...state.castling.dark },
  };
  if (piece.type === "king") castling[piece.player] = { king: false, queen: false };
  for (const player of ["light", "dark"] as const) {
    const row = homeRow(player);
    for (const square of [move.from, move.to]) {
      if (square.row !== row) continue;
      if (square.col === 0) castling[player].queen = false;
      if (square.col === 7) castling[player].king = false;
    }
  }
  return castling;
}

/** Plays a move if it is legal. A pawn reaching the far rank becomes a queen unless told otherwise. */
export function playMove(state: ChessState, move: ChessMove): ChessState {
  const legal = legalMovesFrom(state, move.from).find((candidate) => matches(candidate, move));
  if (!legal) return state;
  const piece = pieceAt(state.board, legal.from);
  if (!piece) return state;
  const applied = applyBoard(state, legal);
  const player = state.turn;
  const turn = opponent(player);
  const double = piece.type === "pawn" && Math.abs(legal.to.row - legal.from.row) === 2;
  const base = {
    board: applied.board,
    turn,
    castling: nextCastling(state, legal, piece),
    enPassant: double ? { row: (legal.from.row + legal.to.row) / 2, col: legal.from.col } : null,
  };
  const key = positionKey(base);
  const seen = { ...state.seen, [key]: (state.seen[key] ?? 0) + 1 };
  const halfmove = piece.type === "pawn" || applied.captured ? 0 : state.halfmove + 1;
  const draft: ChessState = {
    ...base,
    halfmove,
    check: inCheck(applied.board, turn),
    winner: null,
    draw: null,
    moves: state.moves,
    seen,
  };
  const replies = legalMoves(draft).length;
  const winner = replies === 0 && draft.check ? player : null;
  let draw: DrawReason | null = null;
  if (replies === 0 && !draft.check) draw = "stalemate";
  else if (!winner && (seen[key] ?? 0) >= 3) draw = "repetition";
  else if (!winner && halfmove >= 100) draw = "fifty";
  else if (!winner && insufficientMaterial(applied.board)) draw = "material";
  const suffix = winner ? "#" : draft.check ? "+" : "";
  const record: MoveRecord = {
    move: legal,
    player,
    piece: piece.type,
    captured: applied.captured,
    castle: applied.castle,
    enPassant: applied.enPassant,
    san: `${sanFor(state, legal, applied)}${suffix}`,
  };
  return { ...draft, winner, draw, moves: [...state.moves, record] };
}

export function replayChess(moves: ChessMove[]): ChessState {
  return moves.reduce((state, move) => playMove(state, move), createChess());
}

export function undoChess(state: ChessState): ChessState {
  if (state.moves.length === 0) return state;
  return replayChess(state.moves.slice(0, -1).map((record) => record.move));
}

/** Pieces each player has taken, in the order they fell. */
export function capturedBy(state: ChessState): Record<Player, PieceType[]> {
  const taken: Record<Player, PieceType[]> = { light: [], dark: [] };
  for (const record of state.moves) if (record.captured) taken[record.player].push(record.captured);
  return taken;
}
