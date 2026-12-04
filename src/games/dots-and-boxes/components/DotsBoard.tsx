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
  dark: "bg-primary",
  light: "bg-secondary",
};

const wash: Record<Player, string> = {
  dark: "bg-primary/15 text-primary",
  light: "bg-secondary/20 text-secondary",
};

function Dot() {
  return (
    <span className="piece-3d text-foreground relative z-10 size-3 shrink-0 rounded-full sm:size-4" />
  );
}

function Line({
  edge,
  fresh,
  label,
}: {
  edge: Edge;
  fresh: boolean;
  label: string;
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
        className={`absolute ${horizontal ? "inset-x-1 top-1/2 h-1.5 -translate-y-1/2" : "inset-y-1 left-1/2 w-1.5 -translate-x-1/2"}`}
      >
        <span
          className={`block size-full rounded-full ${owner ? `${ink[owner]} tile-3d` : "bg-foreground/0 group-hover:bg-foreground/25"} ${fresh && horizontal ? "animate-draw-x" : ""} ${fresh && !horizontal ? "animate-draw-y" : ""}`}
        />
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
      className={`flex aspect-square min-w-0 flex-1 items-center justify-center rounded-2xl ${owner ? `${wash[owner]} hole-3d text-[0.8rem]` : ""}`}
    >
      {owner ? (
        <Face
          className={`size-2/3 drop-shadow-[0_2px_1px_color-mix(in_oklab,var(--shade)_35%,transparent)] ${fresh ? "animate-pop" : ""}`}
          strokeWidth={2.25}
          aria-hidden
        />
      ) : null}
    </div>
  );
}

export function DotsBoard() {
  const t = useMessages();
  const lastKey = useDots((state) =>
    state.last ? edgeKey(state.last.edge) : "",
  );

  return (
    <div className="bg-card surface-raised mx-auto w-full max-w-xl rounded-[2rem] p-3 sm:p-5">
      {Array.from({ length: BOXES + 1 }, (_, row) => (
        <div key={row}>
          <div className="flex items-center">
            {Array.from({ length: BOXES }, (_, col) => {
              const edge: Edge = { dir: "h", row, col };
              return (
                <div key={`h-${col}`} className="contents">
                  <Dot />
                  <Line
                    edge={edge}
                    fresh={lastKey === edgeKey(edge)}
                    label={fill(t.dots.line, { n: row * BOXES + col + 1 })}
                  />
                </div>
              );
            })}
            <Dot />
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
