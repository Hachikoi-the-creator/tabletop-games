import { useState } from "react";
import { fill, useMessages } from "@/i18n";
import { SIZE, pointName, type Player } from "../logic/engine";
import { useGomoku } from "../store";
import { usePlayerNames } from "@/hooks/usePlayerNames";

const stones: Record<Player, string> = {
  dark: "text-primary",
  light: "text-secondary",
};

/** The traditional marked points on a 15×15 board. */
const STAR_POINTS = [3, 7, 11].flatMap((row) => [3, 7, 11].map((col) => ({ row, col })));

function GridLines() {
  const end = SIZE - 0.5;
  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      aria-hidden
    >
      {Array.from({ length: SIZE }, (_, index) => (
        <g key={index} style={{ stroke: "var(--shade)", strokeOpacity: 0.45 }} strokeWidth={0.05}>
          <line x1={0.5} x2={end} y1={index + 0.5} y2={index + 0.5} />
          <line y1={0.5} y2={end} x1={index + 0.5} x2={index + 0.5} />
        </g>
      ))}
      {STAR_POINTS.map(({ row, col }) => (
        <circle
          key={`${row}-${col}`}
          cx={col + 0.5}
          cy={row + 0.5}
          r={0.12}
          style={{ fill: "var(--shade)", fillOpacity: 0.55 }}
        />
      ))}
    </svg>
  );
}

export function GomokuBoard() {
  const board = useGomoku((state) => state.board);
  const turn = useGomoku((state) => state.turn);
  const winner = useGomoku((state) => state.winner);
  const draw = useGomoku((state) => state.draw);
  const line = useGomoku((state) => state.line);
  const moves = useGomoku((state) => state.moves);
  const play = useGomoku((state) => state.play);
  const t = useMessages();
  const players = usePlayerNames();
  const [hover, setHover] = useState<string | null>(null);
  const names = { dark: players.dark, light: players.light };
  const over = Boolean(winner) || draw;
  const last = moves.at(-1);

  return (
    <div className="bg-accent surface-raised mx-auto w-full max-w-[min(40rem,calc(100dvh_-_16rem))] rounded-[1.75rem] p-2 sm:p-3">
      <div className="hole-3d relative rounded-2xl bg-linear-to-br from-[color-mix(in_oklab,var(--shine)_18%,transparent)] to-[color-mix(in_oklab,var(--shade)_10%,transparent)] text-[1.2rem]">
        <GridLines />
        <div
          className="relative grid grid-cols-[repeat(15,minmax(0,1fr))]"
          role="grid"
          aria-label={t.gomoku.board}
        >
          {board.map((row, rowIndex) => (
            <div key={rowIndex} role="row" className="contents">
              {row.map((cell, colIndex) => {
                const point = pointName(rowIndex, colIndex);
                const key = `${rowIndex}-${colIndex}`;
                const winning = line.some(
                  (slot) => slot.row === rowIndex && slot.col === colIndex,
                );
                const fresh = last?.row === rowIndex && last.col === colIndex;
                return (
                  <button
                    key={key}
                    type="button"
                    role="gridcell"
                    aria-label={
                      cell
                        ? fill(t.gomoku.stone, { name: names[cell], point })
                        : fill(t.gomoku.point, { point })
                    }
                    disabled={cell !== null || over}
                    onClick={() => play(rowIndex, colIndex)}
                    onPointerEnter={() => setHover(key)}
                    onPointerLeave={() => setHover(null)}
                    className="focus-visible:ring-primary-foreground relative flex aspect-square items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default"
                  >
                    {cell ? (
                      <span
                        className={`piece-3d relative size-[86%] rounded-full text-[0.9rem] ${stones[cell]} ${fresh ? "animate-place-stone" : ""} ${winning ? "animate-pulse-target ring-primary-foreground ring-2" : ""}`}
                      >
                        {fresh && !winning ? (
                          <span className="bg-primary-foreground/80 absolute top-1/2 left-1/2 size-[28%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
                        ) : null}
                      </span>
                    ) : hover === key && !over ? (
                      <span
                        className={`piece-3d size-[86%] rounded-full text-[0.9rem] opacity-45 ${stones[turn]}`}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
