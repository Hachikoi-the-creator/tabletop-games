export type Player = "dark" | "light";
export type PieceKind = "man" | "king";

export type Piece = {
  id: string;
  player: Player;
  kind: PieceKind;
  row: number;
  col: number;
};

export type CheckersMove = {
  pieceId: string;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  capturedId: string | null;
};

export type CheckersCore = {
  pieces: Piece[];
  turn: Player;
  chainPieceId: string | null;
  winner: Player | null;
  draw: boolean;
  /** Quiet king moves since the last capture, crowning, or man move. */
  noProgress: number;
  repetitions: Record<string, number>;
};

export type CheckersLogEntry = {
  player: Player;
  text: string;
  capture: boolean;
  promotion: boolean;
};

export type CheckersState = CheckersCore & {
  past: CheckersCore[];
  log: CheckersLogEntry[];
};

const FILES = "abcdefgh";
const DARK_FORWARD = 1;
const LIGHT_FORWARD = -1;
const DRAW_AFTER_QUIET_KING_MOVES = 80;

const CAPTURE_DELTAS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

export function opponent(player: Player): Player {
  return player === "dark" ? "light" : "dark";
}

export function squareName(row: number, col: number) {
  return `${FILES[col] ?? "?"}${8 - row}`;
}

export function positionKey(
  state: Pick<CheckersCore, "pieces" | "turn" | "chainPieceId">,
) {
  const board = state.pieces
    .map((piece) => `${piece.player}:${piece.kind}:${piece.row}:${piece.col}`)
    .sort()
    .join("|");
  return `${state.turn}:${state.chainPieceId ?? "-"}:${board}`;
}

function inBounds(row: number, col: number) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function forwardOf(player: Player) {
  return player === "dark" ? DARK_FORWARD : LIGHT_FORWARD;
}

function promotionRow(player: Player) {
  return player === "dark" ? 7 : 0;
}

function occupancy(pieces: Piece[]) {
  const map = new Map<string, Piece>();
  for (const piece of pieces) map.set(`${piece.row},${piece.col}`, piece);
  return map;
}

function quietDeltas(piece: Piece): readonly (readonly [number, number])[] {
  if (piece.kind === "king") return CAPTURE_DELTAS;
  const dir = forwardOf(piece.player);
  return [
    [dir, 1],
    [dir, -1],
  ];
}

function quietMoves(
  piece: Piece,
  occupied: Map<string, Piece>,
): CheckersMove[] {
  const moves: CheckersMove[] = [];
  for (const [rowDelta, colDelta] of quietDeltas(piece)) {
    const row = piece.row + rowDelta;
    const col = piece.col + colDelta;
    if (!inBounds(row, col) || occupied.has(`${row},${col}`)) continue;
    moves.push({
      pieceId: piece.id,
      fromRow: piece.row,
      fromCol: piece.col,
      toRow: row,
      toCol: col,
      capturedId: null,
    });
  }
  return moves;
}

/** English draughts: men capture forward only, kings in all four directions. Pieces are removed as they are jumped. */
function captureMoves(
  piece: Piece,
  occupied: Map<string, Piece>,
): CheckersMove[] {
  const moves: CheckersMove[] = [];
  for (const [rowDelta, colDelta] of quietDeltas(piece)) {
    const overRow = piece.row + rowDelta;
    const overCol = piece.col + colDelta;
    const landRow = piece.row + rowDelta * 2;
    const landCol = piece.col + colDelta * 2;
    if (!inBounds(landRow, landCol) || occupied.has(`${landRow},${landCol}`))
      continue;
    const jumped = occupied.get(`${overRow},${overCol}`);
    if (!jumped || jumped.player === piece.player) continue;
    moves.push({
      pieceId: piece.id,
      fromRow: piece.row,
      fromCol: piece.col,
      toRow: landRow,
      toCol: landCol,
      capturedId: jumped.id,
    });
  }
  return moves;
}

export function getLegalMoves(state: CheckersState): CheckersMove[] {
  if (state.winner || state.draw) return [];
  const occupied = occupancy(state.pieces);
  if (state.chainPieceId) {
    const piece = state.pieces.find((item) => item.id === state.chainPieceId);
    return piece ? captureMoves(piece, occupied) : [];
  }
  const side = state.pieces.filter((piece) => piece.player === state.turn);
  const captures = side.flatMap((piece) => captureMoves(piece, occupied));
  if (captures.length > 0) return captures;
  return side.flatMap((piece) => quietMoves(piece, occupied));
}

function snapshot(state: CheckersState): CheckersCore {
  return {
    pieces: state.pieces,
    turn: state.turn,
    chainPieceId: state.chainPieceId,
    winner: state.winner,
    draw: state.draw,
    noProgress: state.noProgress,
    repetitions: state.repetitions,
  };
}

function notation(move: CheckersMove, promoted: boolean) {
  const joiner = move.capturedId ? "x" : "-";
  return `${squareName(move.fromRow, move.fromCol)}${joiner}${squareName(move.toRow, move.toCol)}${promoted ? "=K" : ""}`;
}

export function createCheckers(first: Player = "dark"): CheckersState {
  const pieces: Piece[] = [];
  let darkCount = 0;
  let lightCount = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      if ((row + col) % 2 === 0) continue;
      if (row <= 2) {
        pieces.push({
          id: `dark-${darkCount}`,
          player: "dark",
          kind: "man",
          row,
          col,
        });
        darkCount += 1;
      } else if (row >= 5) {
        pieces.push({
          id: `light-${lightCount}`,
          player: "light",
          kind: "man",
          row,
          col,
        });
        lightCount += 1;
      }
    }
  }
  const state: CheckersState = {
    pieces,
    turn: first,
    chainPieceId: null,
    winner: null,
    draw: false,
    noProgress: 0,
    repetitions: {},
    past: [],
    log: [],
  };
  state.repetitions = { [positionKey(state)]: 1 };
  return state;
}

export function applyMove(
  state: CheckersState,
  move: CheckersMove,
): CheckersState {
  if (state.winner || state.draw) return state;
  const chosen = getLegalMoves(state).find(
    (legal) =>
      legal.pieceId === move.pieceId &&
      legal.toRow === move.toRow &&
      legal.toCol === move.toCol,
  );
  if (!chosen) return state;

  const mover = state.pieces.find((piece) => piece.id === chosen.pieceId);
  if (!mover) return state;

  const promoted =
    mover.kind === "man" && chosen.toRow === promotionRow(mover.player);
  const kind: PieceKind = promoted ? "king" : mover.kind;
  const pieces = state.pieces
    .filter((piece) => piece.id !== chosen.capturedId)
    .map((piece) =>
      piece.id === chosen.pieceId
        ? { ...piece, row: chosen.toRow, col: chosen.toCol, kind }
        : piece,
    );

  const noProgress =
    chosen.capturedId || promoted || mover.kind === "man"
      ? 0
      : state.noProgress + 1;

  const occupied = occupancy(pieces);
  const updated = pieces.find((piece) => piece.id === chosen.pieceId);
  // Crowning ends the turn immediately, even when the new king could jump again.
  const mustContinue =
    Boolean(chosen.capturedId) &&
    !promoted &&
    updated !== undefined &&
    captureMoves(updated, occupied).length > 0;

  const chainPieceId = mustContinue ? chosen.pieceId : null;
  const turn = mustContinue ? state.turn : opponent(state.turn);
  const key = positionKey({ pieces, turn, chainPieceId });
  const repetitions = {
    ...state.repetitions,
    [key]: (state.repetitions[key] ?? 0) + 1,
  };

  let winner: Player | null = null;
  let draw = false;
  if (!mustContinue) {
    const rivalPieces = pieces.some((piece) => piece.player === turn);
    const rivalCanMove =
      rivalPieces &&
      getLegalMoves({
        ...state,
        pieces,
        turn,
        chainPieceId: null,
        winner: null,
        draw: false,
      }).length > 0;
    if (!rivalCanMove) winner = state.turn;
    else if (
      (repetitions[key] ?? 0) >= 3 ||
      noProgress >= DRAW_AFTER_QUIET_KING_MOVES
    )
      draw = true;
  }

  return {
    pieces,
    turn: winner || draw ? state.turn : turn,
    chainPieceId: winner || draw ? null : chainPieceId,
    winner,
    draw,
    noProgress,
    repetitions,
    past: [...state.past, snapshot(state)],
    log: [
      ...state.log,
      {
        player: state.turn,
        text: notation(chosen, promoted),
        capture: Boolean(chosen.capturedId),
        promotion: promoted,
      },
    ],
  };
}

export function undoMove(state: CheckersState): CheckersState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return {
    ...previous,
    past: state.past.slice(0, -1),
    log: state.log.slice(0, -1),
  };
}
