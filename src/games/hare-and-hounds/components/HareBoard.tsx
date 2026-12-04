import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
} from "react";
import { Footprints } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { hopElement, type Personality } from "@/lib/motion";
import { Hare, Hound } from "./Animals";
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
      className={`pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-[64%] ${shape}`}
    >
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        className={`focus-visible:ring-accent pointer-events-auto size-full touch-none rounded-full focus-visible:ring-2 focus-visible:outline-none ${selected ? "ring-accent animate-bounce-soft ring-2" : "animate-breathe"}`}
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
      className="bg-secondary surface-raised @container relative aspect-[5/3] w-full overflow-hidden rounded-[2rem]"
      data-hare-board
    >
      <Field />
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
                shape="size-[17cqw]"
                skipRef={skipRef}
                onSelect={() => choose(hound.id)}
                onSettled={unlock}
                {...bind}
              >
                <Hound variant={Number(hound.id.slice(1))} className="size-full" />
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
                shape="size-[17cqw]"
                skipRef={skipRef}
                onSelect={() => choose("hare")}
                onSettled={unlock}
                {...bind}
              >
                <Hare className="size-full" />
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
              {selected === "hare" ? <Hare /> : <Hound />}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

const SOIL = {
  lip: "color-mix(in oklab, color-mix(in oklab, var(--color-accent) 45%, var(--shine)) 55%, var(--color-secondary))",
  wall: "color-mix(in oklab, var(--color-accent) 22%, var(--shade))",
  floor: "color-mix(in oklab, var(--color-accent) 42%, var(--shade))",
  grit: "color-mix(in oklab, var(--color-accent) 60%, var(--shade))",
};

/** Deterministic scatter so the grass looks the same on every render and both screens. */
function scatter(count: number) {
  let seed = 7;
  const next = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  return Array.from({ length: count }, () => ({ x: next() * 800, y: next() * 480, s: 0.7 + next() * 0.7 }));
}

const TUFTS = scatter(70);

function Trench({ from, to, stroke, width, dy = 0, dash }: { from: number; to: number; stroke: string; width: number; dy?: number; dash?: string }) {
  const a = NODES[from];
  const b = NODES[to];
  if (!a || !b) return null;
  return (
    <line
      x1={a.x}
      y1={a.y + dy}
      x2={b.x}
      y2={b.y + dy}
      style={{ stroke }}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={dash}
    />
  );
}

/** A meadow with the paths dug into it as trenches and a burrow at every point. */
function Field() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 800 480" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
      <defs>
        <filter id={`${id}-rough`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="9" />
        </filter>
        <filter id={`${id}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.1" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id={`${id}-burrow`} cx="0.5" cy="0.42" r="0.55">
          <stop offset="0" style={{ stopColor: "var(--shade)", stopOpacity: 0.95 }} />
          <stop offset="0.6" style={{ stopColor: SOIL.wall }} />
          <stop offset="1" style={{ stopColor: SOIL.floor }} />
        </radialGradient>
        <radialGradient id={`${id}-light`} cx="0.3" cy="0.1" r="1">
          <stop offset="0" style={{ stopColor: "var(--shine)", stopOpacity: 0.22 }} />
          <stop offset="1" style={{ stopColor: "var(--shade)", stopOpacity: 0.2 }} />
        </radialGradient>
      </defs>
      <rect width="800" height="480" fill={`url(#${id}-light)`} />
      <rect width="800" height="480" style={{ fill: "var(--shade)" }} opacity={0.14} filter={`url(#${id}-grain)`} />
      <g strokeLinecap="round" fill="none">
        {TUFTS.map((tuft, index) => (
          <g key={index} transform={`translate(${tuft.x} ${tuft.y}) scale(${tuft.s})`} style={{ stroke: index % 3 ? "color-mix(in oklab, var(--color-secondary), var(--shade) 30%)" : "color-mix(in oklab, var(--color-secondary), var(--shine) 30%)" }} strokeWidth={2}>
            <path d="M0 0C-1 -5 -4 -8 -6 -10" />
            <path d="M0 0C0 -6 1 -10 2 -13" />
            <path d="M0 0C2 -4 5 -6 7 -7" />
          </g>
        ))}
      </g>
      <g filter={`url(#${id}-rough)`}>
        {EDGES.map(([from, to]) => (
          <Trench key={`lip-${from}-${to}`} from={from} to={to} stroke={SOIL.lip} width={38} dy={3} />
        ))}
        {EDGES.map(([from, to]) => (
          <Trench key={`wall-${from}-${to}`} from={from} to={to} stroke={SOIL.wall} width={32} />
        ))}
        {EDGES.map(([from, to]) => (
          <Trench key={`floor-${from}-${to}`} from={from} to={to} stroke={SOIL.floor} width={20} dy={4} />
        ))}
        {EDGES.map(([from, to]) => (
          <Trench key={`grit-${from}-${to}`} from={from} to={to} stroke={SOIL.grit} width={3} dy={6} dash="1 9" />
        ))}
        {NODES.map((node) => (
          <g key={node.id}>
            <ellipse cx={node.x} cy={node.y + 3} rx={34} ry={28} style={{ fill: SOIL.lip }} />
            <ellipse cx={node.x} cy={node.y} rx={31} ry={25} style={{ fill: SOIL.wall }} />
            <ellipse cx={node.x} cy={node.y + 2} rx={22} ry={16} fill={`url(#${id}-burrow)`} />
          </g>
        ))}
      </g>
      <rect width="800" height="480" style={{ fill: SOIL.wall }} opacity={0.18} filter={`url(#${id}-grain)`} />
    </svg>
  );
}

function matches(move: HareMove, id: string, node: number) {
  if (move.to !== node) return false;
  return move.side === "hare"
    ? id === "hare"
    : move.houndId === (id as HoundId);
}
