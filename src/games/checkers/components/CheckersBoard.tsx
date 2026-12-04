import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { Circle, Crown } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { hopElement } from "@/lib/motion";
import { RoundFace } from "@/components/game/faces";
import { useDragDrop, type DragPoint } from "@/hooks/useDragDrop";
import { useTravel } from "@/hooks/useTravel";
import { getLegalMoves, squareName, type Piece } from "../logic/engine";
import { useCheckers } from "../store";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type Tone = "primary" | "secondary";

function CheckerPiece({
  piece,
  tone,
  label,
  selected,
  skipRef,
  onSelect,
  onSettled,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: {
  piece: Piece;
  tone: Tone;
  label: string;
  selected: boolean;
  skipRef: RefObject<boolean>;
  onSelect: () => void;
  onSettled: () => void;
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
}) {
  const token = `${piece.row}:${piece.col}`;
  const ref = useTravel(token, onSettled, (element, from) => {
    if (skipRef.current) {
      skipRef.current = false;
      return undefined;
    }
    const [fromRow = piece.row, fromCol = piece.col] = from
      .split(":")
      .map(Number);
    const square = element.closest("[data-square]");
    if (!square) return undefined;
    const bounds = square.getBoundingClientRect();
    return hopElement(
      element,
      (fromCol - piece.col) * bounds.width,
      (fromRow - piece.row) * bounds.height,
      "hop",
    );
  });

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      className={`focus-visible:ring-accent absolute inset-1 z-10 touch-none rounded-full focus-visible:ring-2 focus-visible:outline-none ${tone === "primary" ? "text-primary" : "text-secondary"} ${selected ? "ring-accent ring-2" : ""}`}
      onPointerDown={(event) => {
        onSelect();
        onPointerDown(event);
      }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <div ref={ref} className="size-full">
        <div
          className={`size-full ${selected ? "animate-bounce-soft" : "animate-breathe"}`}
        >
          <span className="relative block size-full">
            <RoundFace className="size-full" />
            {piece.kind === "king" ? (
              <Crown
                className="text-accent absolute top-0 left-1/2 size-[46%] -translate-x-1/2 -translate-y-[18%]"
                strokeWidth={2.25}
                aria-hidden
              />
            ) : null}
          </span>
        </div>
      </div>
    </button>
  );
}

export function CheckersBoard() {
  const pieces = useCheckers((state) => state.pieces);
  const turn = useCheckers((state) => state.turn);
  const chainPieceId = useCheckers((state) => state.chainPieceId);
  const log = useCheckers((state) => state.log);
  const flipped = useCheckers((state) => state.flipped);
  const play = useCheckers((state) => state.play);
  const unlock = useCheckers((state) => state.unlock);
  const t = useMessages();
  const players = usePlayerNames();
  const [picked, setPicked] = useState<{
    turn: typeof turn;
    chain: string | null;
    id: string | null;
  }>({
    turn,
    chain: chainPieceId,
    id: chainPieceId,
  });
  const [shake, setShake] = useState(false);
  const skipRef = useRef(false);
  const previousLog = useRef(0);
  const legal = getLegalMoves(useCheckers.getState());
  const names = { dark: players.dark, light: players.light };

  let selected = picked.id;
  if (picked.turn !== turn || picked.chain !== chainPieceId) {
    selected = chainPieceId;
    setPicked({ turn, chain: chainPieceId, id: chainPieceId });
  }

  useEffect(() => {
    if (log.length > previousLog.current && log.at(-1)?.capture) {
      setShake(true);
      const timer = window.setTimeout(() => setShake(false), 420);
      previousLog.current = log.length;
      return () => window.clearTimeout(timer);
    }
    previousLog.current = log.length;
  }, [log]);

  const choose = (id: string | null) => {
    setPicked({ turn, chain: chainPieceId, id });
  };

  const onDrop = (point: DragPoint) => {
    const square = document
      .elementFromPoint(point.x, point.y)
      ?.closest("[data-square]");
    const pieceId = selected;
    if (!square || !pieceId) return;
    const row = Number(square.getAttribute("data-row"));
    const col = Number(square.getAttribute("data-col"));
    const move = getLegalMoves(useCheckers.getState()).find(
      (item) =>
        item.pieceId === pieceId && item.toRow === row && item.toCol === col,
    );
    if (!move) return;
    skipRef.current = true;
    play(move);
  };

  const { point, bind } = useDragDrop(onDrop);
  const dragged = point
    ? pieces.find((piece) => piece.id === selected)
    : undefined;

  return (
    <div
      className={`bg-secondary surface-raised rounded-[2rem] p-3 ${flipped ? "rotate-180" : ""} transition-transform duration-500`}
    >
      <p
        className={`font-display px-2 pb-2 text-center ${flipped ? "" : ""} text-primary-foreground`}
      >
        {names.dark}
      </p>
      <div
        className={`relative grid grid-cols-8 overflow-hidden rounded-2xl ${shake ? "animate-shake" : ""}`}
        role="group"
        aria-label={t.lobby.checkers}
      >
        <span className="hole-3d pointer-events-none absolute inset-0 z-[5] rounded-2xl text-[1.5rem]" />
        {Array.from({ length: 8 }, (_, row) =>
          Array.from({ length: 8 }, (_, col) => {
            const playable = (row + col) % 2 === 1;
            const occupant = pieces.find(
              (piece) => piece.row === row && piece.col === col,
            );
            const move = legal.find(
              (item) =>
                item.pieceId === selected &&
                item.toRow === row &&
                item.toCol === col,
            );
            const square = squareName(row, col);
            return (
              <div
                key={`${row}-${col}`}
                data-square
                data-row={row}
                data-col={col}
                className={`relative aspect-square ${playable ? "bg-muted bg-linear-to-br from-[color-mix(in_oklab,var(--shine)_6%,transparent)] to-[color-mix(in_oklab,var(--shade)_10%,transparent)]" : "bg-card"}`}
              >
                {move ? (
                  <button
                    type="button"
                    aria-label={fill(t.checkers.moveTo, { square })}
                    className="absolute inset-0 z-0"
                    onClick={() => play(move)}
                  >
                    <Circle
                      className="text-accent animate-pulse-dot absolute top-1/2 left-1/2 size-8"
                      strokeWidth={3}
                      aria-hidden
                    />
                  </button>
                ) : null}
                {occupant ? (
                  <CheckerPiece
                    piece={occupant}
                    tone={occupant.player === "dark" ? "primary" : "secondary"}
                    label={fill(
                      occupant.kind === "king"
                        ? t.checkers.king
                        : t.checkers.piece,
                      {
                        name: names[occupant.player],
                        square,
                      },
                    )}
                    selected={selected === occupant.id}
                    skipRef={skipRef}
                    onSelect={() => {
                      if (legal.some((item) => item.pieceId === occupant.id))
                        choose(occupant.id);
                    }}
                    onSettled={unlock}
                    onPointerDown={bind.onPointerDown}
                    onPointerMove={bind.onPointerMove}
                    onPointerUp={bind.onPointerUp}
                    onPointerCancel={bind.onPointerCancel}
                  />
                ) : null}
              </div>
            );
          }),
        )}
      </div>
      <p className="font-display text-primary-foreground px-2 pt-2 text-center">
        {names.light}
      </p>
      {dragged
        ? createPortal(
            <div
              className={`pointer-events-none fixed z-50 size-12 ${dragged.player === "dark" ? "text-primary" : "text-secondary"}`}
              style={{
                left: point?.x,
                top: point?.y,
                transform: "translate(-50%, -50%)",
              }}
            >
              <span className="relative block size-full">
                <RoundFace className="size-full" />
                {dragged.kind === "king" ? (
                  <Crown
                    className="text-accent absolute top-0 left-1/2 size-[46%] -translate-x-1/2 -translate-y-[18%]"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                ) : null}
              </span>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
