import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
} from "react";
import { Footprints } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { hopElement, type Personality } from "@/lib/motion";
import { BunnyFace, HoundFace } from "@/components/game/faces";
import { useDragDrop, type DragPoint } from "@/hooks/useDragDrop";
import { useTravel } from "@/hooks/useTravel";
import {
  EDGES,
  NODES,
  getLegalMoves,
  type HareMove,
  type HoundId,
} from "../logic/engine";
import { useHare } from "../store";
import { usePlayerNames } from "@/hooks/usePlayerNames";

function Animal({
  token,
  personality,
  label,
  selected,
  tone,
  shape,
  skipRef,
  onSelect,
  onSettled,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  children,
}: {
  token: string;
  personality: Personality;
  label: string;
  selected: boolean;
  tone: string;
  shape: string;
  skipRef: RefObject<boolean>;
  onSelect: () => void;
  onSettled: () => void;
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
  children: ReactNode;
}) {
  const ref = useTravel(token, onSettled, (element, from, to) => {
    if (skipRef.current) {
      skipRef.current = false;
      return undefined;
    }
    const board = element.closest("[data-hare-board]");
    const origin = board?.querySelector(`[data-node="${from}"]`);
    const destination = board?.querySelector(`[data-node="${to}"]`);
    if (!origin || !destination) return undefined;
    const start = origin.getBoundingClientRect();
    const end = destination.getBoundingClientRect();
    return hopElement(
      element,
      start.left - end.left,
      start.top - end.top,
      personality,
    );
  });

  return (
    <div
      className={`pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 ${shape}`}
    >
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        className={`focus-visible:ring-accent pointer-events-auto size-full touch-none focus-visible:ring-2 focus-visible:outline-none ${tone} ${selected ? "ring-accent animate-bounce-soft ring-2" : "animate-breathe"}`}
        onPointerDown={(event) => {
          onSelect();
          onPointerDown(event);
        }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <div
          ref={ref}
          className="pointer-events-none size-full p-[6%] [&_svg]:pointer-events-none"
        >
          {children}
        </div>
      </button>
    </div>
  );
}

export function HareBoard() {
  const hounds = useHare((state) => state.hounds);
  const hare = useHare((state) => state.hare);
  const turn = useHare((state) => state.turn);
  const play = useHare((state) => state.play);
  const unlock = useHare((state) => state.unlock);
  const t = useMessages();
  const players = usePlayerNames();
  const [picked, setPicked] = useState<{
    turn: typeof turn;
    id: string | null;
  }>({ turn, id: null });
  const skipRef = useRef(false);
  const legal = getLegalMoves(useHare.getState());
  let selected = picked.id;
  if (picked.turn !== turn) {
    selected = null;
    setPicked({ turn, id: null });
  }

  const choose = (id: string) => {
    if (
      !legal.some((move) =>
        move.side === "hare" ? id === "hare" : move.houndId === id,
      )
    )
      return;
    setPicked({ turn, id });
  };

  const onDrop = (point: DragPoint) => {
    const node = Number(
      document
        .elementFromPoint(point.x, point.y)
        ?.closest("[data-node]")
        ?.getAttribute("data-node"),
    );
    const id = selected;
    if (!id || Number.isNaN(node)) return;
    const move = getLegalMoves(useHare.getState()).find((item) =>
      matches(item, id, node),
    );
    if (!move) return;
    skipRef.current = true;
    play(move);
  };

  const { point, bind } = useDragDrop(onDrop);
  const selectedMoves = legal.filter((move) =>
    move.side === "hare" ? selected === "hare" : move.houndId === selected,
  );

  return (
    <div
      className="bg-muted surface-raised @container relative aspect-[5/3] w-full rounded-[2rem]"
      data-hare-board
    >
      <svg
        viewBox="0 0 800 480"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        <ellipse
          cx="140"
          cy="400"
          rx="70"
          ry="28"
          className="fill-secondary/30"
        />
        <ellipse
          cx="620"
          cy="90"
          rx="80"
          ry="30"
          className="fill-secondary/25"
        />
        {EDGES.map(([from, to]) => (
          <line
            key={`shine-${from}-${to}`}
            x1={NODES[from]?.x}
            y1={NODES[from]?.y}
            x2={NODES[to]?.x}
            y2={NODES[to]?.y}
            transform="translate(0 3)"
            style={{ stroke: "var(--shine)", strokeOpacity: 0.45 }}
            strokeWidth="10"
            strokeLinecap="round"
          />
        ))}
        {EDGES.map(([from, to]) => (
          <line
            key={`${from}-${to}`}
            x1={NODES[from]?.x}
            y1={NODES[from]?.y}
            x2={NODES[to]?.x}
            y2={NODES[to]?.y}
            className="stroke-foreground/35"
            strokeWidth="10"
            strokeLinecap="round"
          />
        ))}
      </svg>
      {NODES.map((node) => {
        const hound = hounds.find((item) => item.node === node.id);
        const hareHere = hare === node.id;
        const destination = selectedMoves.some((move) => move.to === node.id);
        return (
          <div
            key={node.id}
            data-node={node.id}
            className="pointer-events-none absolute size-0"
            style={{
              left: `${(node.x / 800) * 100}%`,
              top: `${(node.y / 480) * 100}%`,
            }}
          >
            <span className="bg-card hole-3d pointer-events-none absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full text-[0.8rem]" />
            {destination ? (
              <button
                type="button"
                aria-label={t.hare.moveTo}
                className="pointer-events-auto absolute top-1/2 left-1/2 z-10 size-[14cqw] -translate-x-1/2 -translate-y-1/2 rounded-full"
                onClick={() => {
                  const id = selected;
                  if (!id) return;
                  const move = getLegalMoves(useHare.getState()).find((item) =>
                    matches(item, id, node.id),
                  );
                  if (move) play(move);
                }}
              >
                <span className="bg-accent animate-pulse-target pointer-events-none absolute inset-[18%] rounded-full" />
                <Footprints
                  className="text-accent-foreground pointer-events-none absolute top-1/2 left-1/2 size-[48%] -translate-x-1/2 -translate-y-1/2"
                  strokeWidth={2.5}
                  aria-hidden
                />
              </button>
            ) : null}
            {hound ? (
              <Animal
                token={String(hound.node)}
                personality="lumber"
                label={fill(t.hare.point, {
                  name: players.hounds,
                  n: hound.node + 1,
                })}
                selected={selected === hound.id}
                tone="text-primary"
                shape="size-[18cqw]"
                skipRef={skipRef}
                onSelect={() => choose(hound.id)}
                onSettled={unlock}
                {...bind}
              >
                <HoundFace mark={hound.id !== "h1"} className="size-full" />
              </Animal>
            ) : null}
            {hareHere ? (
              <Animal
                token={String(hare)}
                personality="bound"
                label={fill(t.hare.point, {
                  name: players.hare,
                  n: hare + 1,
                })}
                selected={selected === "hare"}
                tone="text-accent"
                shape="aspect-[80/88] w-[18cqw]"
                skipRef={skipRef}
                onSelect={() => choose("hare")}
                onSettled={unlock}
                {...bind}
              >
                <BunnyFace className="size-full" />
              </Animal>
            ) : null}
          </div>
        );
      })}
      {point
        ? createPortal(
            <div
              className="pointer-events-none fixed z-50 size-14"
              style={{
                left: point.x,
                top: point.y,
                transform: "translate(-50%, -50%)",
              }}
            >
              {selected === "hare" ? <BunnyFace /> : <HoundFace mark />}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function matches(move: HareMove, id: string, node: number) {
  if (move.to !== node) return false;
  return move.side === "hare"
    ? id === "hare"
    : move.houndId === (id as HoundId);
}
