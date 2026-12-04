import { animate } from "animejs";
import { fill, useMessages } from "@/i18n";
import { RoundFace } from "@/components/game/faces";
import { useTravel } from "@/hooks/useTravel";
import {
  COLUMNS,
  GOAL,
  LADDERS,
  SNAKES,
  squareAt,
  squareCell,
  type Hop,
  type Player,
} from "../logic/engine";
import { SNAKES_TIMING, useSnakes } from "../store";
import { usePlayerNames } from "@/hooks/usePlayerNames";

const tokens: Record<Player, string> = {
  dark: "text-primary",
  light: "text-secondary",
};

/** Center of a square in board units (one square is one unit). Square 0 sits just below square 1. */
function centerOf(square: number) {
  if (square <= 0) return { x: 0.5, y: COLUMNS + 0.75 };
  const { row, col } = squareCell(square);
  return { x: col + 0.5, y: row + 0.5 };
}

/** Nudges the two tokens apart so both stay visible on a shared square. */
const NUDGE: Record<Player, number> = { dark: -0.18, light: 0.18 };

function Ladder({ from, to }: { from: number; to: number }) {
  const a = centerOf(from);
  const b = centerOf(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const nx = (-dy / length) * 0.2;
  const ny = (dx / length) * 0.2;
  const rungs = Math.max(2, Math.round(length * 1.6));
  return (
    <g className="stroke-accent-foreground/70" strokeLinecap="round">
      {Array.from({ length: rungs }, (_, index) => {
        const t = (index + 0.5) / rungs;
        const x = a.x + dx * t;
        const y = a.y + dy * t;
        return <line key={index} x1={x - nx} y1={y - ny} x2={x + nx} y2={y + ny} strokeWidth={0.07} />;
      })}
      {[1, -1].map((side) => (
        <line
          key={side}
          x1={a.x + nx * side}
          y1={a.y + ny * side}
          x2={b.x + nx * side}
          y2={b.y + ny * side}
          strokeWidth={0.1}
        />
      ))}
    </g>
  );
}

function Snake({ head, tail, index }: { head: number; tail: number; index: number }) {
  const a = centerOf(head);
  const b = centerOf(tail);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const wiggle = Math.min(1.2, length * 0.35);
  const px = (-dy / length) * wiggle;
  const py = (dx / length) * wiggle;
  const d = `M${a.x} ${a.y} C${a.x + dx / 3 + px} ${a.y + dy / 3 + py} ${a.x + (dx * 2) / 3 - px} ${a.y + (dy * 2) / 3 - py} ${b.x} ${b.y}`;
  const tone = index % 2 === 0 ? "stroke-primary" : "stroke-secondary";
  const fillTone = index % 2 === 0 ? "fill-primary" : "fill-secondary";
  return (
    <g strokeLinecap="round" fill="none">
      <path d={d} className="stroke-foreground/25" strokeWidth={0.34} transform="translate(0.03 0.06)" />
      <path d={d} className={tone} strokeWidth={0.3} />
      <path d={d} className="stroke-primary-foreground/45" strokeWidth={0.08} strokeDasharray="0.12 0.22" />
      <circle cx={a.x} cy={a.y} r={0.24} className={fillTone} />
      <circle cx={a.x - 0.08} cy={a.y - 0.05} r={0.045} className="fill-foreground" />
      <circle cx={a.x + 0.08} cy={a.y - 0.05} r={0.045} className="fill-foreground" />
    </g>
  );
}

function Token({ player, position, moves }: { player: Player; position: number; moves: number }) {
  const t = useMessages();
  const players = usePlayerNames();
  const last = useSnakes((state) => state.last);
  const unlock = useSnakes((state) => state.unlock);
  const names = { dark: players.dark, light: players.light };
  const ref = useTravel(
    String(moves),
    () => {
      if (last?.player === player) unlock();
    },
    (element, from, to) => {
      if (!last || last.player !== player || Number(to) < Number(from)) return undefined;
      const board = element.closest("[data-board]");
      if (!board) return undefined;
      return walkAnimation(element, last, board.getBoundingClientRect().width / COLUMNS);
    },
  );
  const center = centerOf(position);
  return (
    <div
      className={`pointer-events-none absolute z-20 size-[9%] -translate-x-1/2 -translate-y-[60%] ${tokens[player]}`}
      style={{
        left: `${((center.x + NUDGE[player]) / COLUMNS) * 100}%`,
        top: `${(center.y / COLUMNS) * 100}%`,
      }}
      role="img"
      aria-label={fill(t.snakes.position, { name: names[player], n: position })}
    >
      <div ref={ref} className="size-full">
        <RoundFace className="size-full" />
      </div>
    </div>
  );
}

/** Hops square by square through the roll, then rides any ladder or snake. */
function walkAnimation(element: HTMLElement, hop: Hop, unit: number) {
  const end = centerOf(hop.to);
  const offset = (square: number) => {
    const point = centerOf(square);
    return { x: (point.x - end.x) * unit, y: (point.y - end.y) * unit };
  };
  const step = SNAKES_TIMING.step * 1000;
  const start = offset(hop.from);
  const x: { from?: number; to: number; duration: number; ease?: string; delay?: number }[] = [];
  const y: typeof x = [];
  hop.path.forEach((square, index) => {
    const target = offset(square);
    const delay = index === 0 ? useSnakes.getState().tumble * 1000 : 0;
    x.push({ ...(index === 0 ? { from: start.x } : {}), to: target.x, duration: step, delay, ease: "inOutQuad" });
    const previous = index === 0 ? start : offset(hop.path[index - 1] ?? hop.from);
    y.push({
      ...(index === 0 ? { from: start.y } : {}),
      to: Math.min(previous.y, target.y) - unit * 0.45,
      duration: step / 2,
      delay,
      ease: "outQuad",
    });
    y.push({ to: target.y, duration: step / 2, ease: "inQuad" });
  });
  if (hop.via) {
    const slide = SNAKES_TIMING.slide * 1000;
    const ease = hop.via === "ladder" ? "inOutSine" : "inQuad";
    x.push({ to: 0, duration: slide, ease });
    y.push({ to: 0, duration: slide, ease });
  }
  return animate(element, { x, y });
}

export function SnakesBoard() {
  const positions = useSnakes((state) => state.positions);
  const past = useSnakes((state) => state.past);
  const t = useMessages();
  const moves = past.length;
  const ladders = Object.entries(LADDERS).map(([from, to]) => [Number(from), to] as const);
  const snakes = Object.entries(SNAKES).map(([head, tail]) => [Number(head), tail] as const);

  return (
    <div className="bg-secondary surface-raised mx-auto w-full max-w-[min(36rem,calc(100dvh_-_18rem))] rounded-[1.75rem] p-2 pb-10 sm:p-3 sm:pb-12">
      <div
        data-board
        className="relative overflow-visible"
        role="group"
        aria-label={t.snakes.board}
      >
        <div className="hole-3d grid grid-cols-10 overflow-hidden rounded-2xl text-[1.2rem]">
          {Array.from({ length: COLUMNS * COLUMNS }, (_, index) => {
            const row = Math.floor(index / COLUMNS);
            const col = index % COLUMNS;
            const square = squareAt(row, col);
            const goal = square === GOAL;
            return (
              <div
                key={square}
                className={`relative aspect-square ${goal ? "bg-accent" : (row + col) % 2 === 0 ? "bg-card" : "bg-muted"}`}
                aria-label={fill(t.snakes.square, { n: square })}
              >
                <span className="font-display text-muted-foreground absolute top-[6%] left-[10%] text-[clamp(0.5rem,1.8vw,0.8rem)] leading-none">
                  {square}
                </span>
              </div>
            );
          })}
        </div>
        <svg
          className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible"
          viewBox={`0 0 ${COLUMNS} ${COLUMNS}`}
          aria-hidden
        >
          {ladders.map(([from, to]) => (
            <Ladder key={from} from={from} to={to} />
          ))}
          {snakes.map(([head, tail], index) => (
            <Snake key={head} head={head} tail={tail} index={index} />
          ))}
        </svg>
        <span className="font-display text-secondary-foreground absolute top-full left-[1%] mt-1 text-xs sm:text-sm">
          {t.snakes.start}
        </span>
        {(["dark", "light"] as const).map((player) => (
          <Token key={player} player={player} position={positions[player]} moves={moves} />
        ))}
      </div>
    </div>
  );
}
