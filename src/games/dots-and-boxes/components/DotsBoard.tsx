import {
  Bird,
  Bug,
  Cat,
  Cherry,
  Cloud,
  Dog,
  Fish,
  Flower2,
  Moon,
  Rabbit,
  Squirrel,
  Sun,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { fill, useMessages } from "@/i18n";
import { BOXES, edgeKey, type Edge, type Player } from "../logic/engine";
import { useDots } from "../store";

const faces: LucideIcon[] = [
  Cat,
  Bird,
  Fish,
  Rabbit,
  Squirrel,
  Bug,
  Flower2,
  Cherry,
  Sun,
  Cloud,
  Moon,
  Dog,
];

const ink: Record<Player, string> = {
  dark: "text-primary",
  light: "text-secondary",
};

const hatch: Record<Player, string> = {
  dark: "var(--color-primary)",
  light: "var(--color-secondary)",
};

/** Small offsets in percent, fixed per edge, so every line has its own slightly crooked hand-drawn path. */
function wobble(key: string) {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  const pick = (shift: number) => (((hash >> shift) % 9) - 4) * 0.9;
  return [pick(0), pick(2), pick(4), pick(6)] as const;
}

/** Graphite wobble and paper grain shared by every pencil mark on the sheet. */
function PencilFilter({ id }: { id: string }) {
  return (
    <svg className="absolute size-0" aria-hidden>
      <defs>
        <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" result="wobbly" />
          <feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.2 0 0 0 -0.2" result="grain" />
          <feComposite in="wobbly" in2="grain" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

function Dot({ filter }: { filter: string }) {
  return (
    <svg className="text-foreground relative z-10 size-3 shrink-0 overflow-visible sm:size-4" viewBox="0 0 10 10" aria-hidden>
      <g filter={`url(#${filter})`} fill="currentColor" opacity={0.85}>
        <circle cx={5} cy={5} r={3.4} />
        <circle cx={5.4} cy={4.6} r={2.6} />
      </g>
    </svg>
  );
}

function Stroke({ edge, filter, owner }: { edge: Edge; filter: string; owner: Player }) {
  const [a, b, c, d] = wobble(edgeKey(edge));
  const horizontal = edge.dir === "h";
  const at = (along: number, across: number) =>
    horizontal ? { x: `${along}%`, y: `${50 + across}%` } : { x: `${50 + across}%`, y: `${along}%` };
  const pass = (from: number, to: number, start: number, end: number, width: number, opacity: number) => {
    const p = at(from, start);
    const q = at(to, end);
    return <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth={width} opacity={opacity} />;
  };
  return (
    <svg className={`absolute inset-0 size-full overflow-visible ${ink[owner]}`} aria-hidden>
      <g filter={`url(#${filter})`} stroke="currentColor" strokeLinecap="round">
        {pass(2 + Math.abs(a) / 2, 98 - Math.abs(b) / 2, a, b * 1.6, 4.4, 0.95)}
        {pass(4, 96, c * 1.4, d, 2.6, 0.7)}
      </g>
    </svg>
  );
}

function Line({
  edge,
  fresh,
  label,
  filter,
}: {
  edge: Edge;
  fresh: boolean;
  label: string;
  filter: string;
}) {
  const owner = useDots((state) => state.lines[edgeKey(edge)]);
  const play = useDots((state) => state.play);
  const ended = useDots((state) => state.winner !== null || state.draw);
  const horizontal = edge.dir === "h";

  return (
    <button
      type="button"
      aria-label={label}
      disabled={Boolean(owner) || ended}
      onClick={() => play(edge)}
      className={`group relative ${horizontal ? "h-8 min-w-0 flex-1 sm:h-10" : "w-3 shrink-0 sm:w-4"}`}
    >
      <span
        className={`absolute ${horizontal ? "inset-x-0 top-1/2 h-4 -translate-y-1/2" : "inset-y-0 left-1/2 w-4 -translate-x-1/2"} ${fresh && horizontal ? "animate-draw-x" : ""} ${fresh && !horizontal ? "animate-draw-y" : ""}`}
      >
        {owner ? (
          <Stroke edge={edge} filter={filter} owner={owner} />
        ) : (
          <span
            className={`border-foreground/0 group-hover:border-foreground/30 absolute ${horizontal ? "inset-x-1 top-1/2 border-t-2 border-dashed" : "inset-y-1 left-1/2 border-l-2 border-dashed"}`}
          />
        )}
      </span>
    </button>
  );
}

function ClaimedBox({ row, col }: { row: number; col: number }) {
  const owner = useDots((state) => state.boxes[row]?.[col] ?? null);
  const fresh = useDots((state) =>
    Boolean(
      state.last?.claimed.some((box) => box.row === row && box.col === col),
    ),
  );
  const Face = faces[(row * BOXES + col) % faces.length] ?? Cat;
  return (
    <div
      className={`flex aspect-square min-w-0 flex-1 items-center justify-center ${owner ? ink[owner] : ""} ${fresh ? "animate-pop" : ""}`}
      style={
        owner
          ? {
              backgroundImage: `repeating-linear-gradient(${(row + col) % 2 ? -52 : -38}deg, color-mix(in oklab, ${hatch[owner]} 34%, transparent) 0 1.5px, transparent 1.5px 5px)`,
            }
          : undefined
      }
    >
      {owner ? <Face className="size-1/2 opacity-80" strokeWidth={1.75} aria-hidden /> : null}
    </div>
  );
}

export function DotsBoard() {
  const t = useMessages();
  const filter = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const lastKey = useDots((state) =>
    state.last ? edgeKey(state.last.edge) : "",
  );

  return (
    <div className="paper relative mx-auto w-full max-w-xl -rotate-[0.6deg] rounded-md p-3 sm:p-5">
      <PencilFilter id={filter} />
      {Array.from({ length: BOXES + 1 }, (_, row) => (
        <div key={row}>
          <div className="flex items-center">
            {Array.from({ length: BOXES }, (_, col) => {
              const edge: Edge = { dir: "h", row, col };
              return (
                <div key={`h-${col}`} className="contents">
                  <Dot filter={filter} />
                  <Line
                    edge={edge}
                    fresh={lastKey === edgeKey(edge)}
                    filter={filter}
                    label={fill(t.dots.line, { n: row * BOXES + col + 1 })}
                  />
                </div>
              );
            })}
            <Dot filter={filter} />
          </div>
          {row < BOXES ? (
            <div className="flex items-stretch">
              {Array.from({ length: BOXES }, (_, col) => {
                const edge: Edge = { dir: "v", row, col };
                return (
                  <div key={`v-${col}`} className="contents">
                    <Line
                      edge={edge}
                      fresh={lastKey === edgeKey(edge)}
                      filter={filter}
                      label={fill(t.dots.line, {
                        n: (BOXES + 1) * BOXES + row * (BOXES + 1) + col + 1,
                      })}
                    />
                    <ClaimedBox row={row} col={col} />
                  </div>
                );
              })}
              <Line
                edge={{ dir: "v", row, col: BOXES }}
                fresh={lastKey === edgeKey({ dir: "v", row, col: BOXES })}
                filter={filter}
                label={fill(t.dots.line, {
                  n: (BOXES + 1) * BOXES + row * (BOXES + 1) + BOXES + 1,
                })}
              />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
