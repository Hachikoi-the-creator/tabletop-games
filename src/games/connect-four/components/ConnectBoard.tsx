import { useState } from "react";
import type { CSSProperties } from "react";
import { ArrowDown } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { COLS, ROWS, landingRow, type Player } from "../logic/engine";
import { dropSeconds, useConnect } from "../store";
import { usePlayerNames } from "@/hooks/usePlayerNames";

const discs: Record<Player, string> = {
  dark: "text-primary",
  light: "text-accent",
};

export function ConnectBoard() {
  const board = useConnect((state) => state.board);
  const turn = useConnect((state) => state.turn);
  const winner = useConnect((state) => state.winner);
  const draw = useConnect((state) => state.draw);
  const last = useConnect((state) => state.last);
  const line = useConnect((state) => state.line);
  const motion = useConnect((state) => state.motion);
  const play = useConnect((state) => state.play);
  const t = useMessages();
  const players = usePlayerNames();
  const [hover, setHover] = useState<number | null>(null);
  const names = { dark: players.dark, light: players.light };
  const over = Boolean(winner) || draw;

  return (
    <div className="bg-secondary surface-raised rounded-[2rem] p-3 sm:p-4">
      <p className="font-display text-primary-foreground flex items-center justify-center gap-2 pb-3">
        <span className={`disc-3d size-4 rounded-full ${discs[turn]}`} aria-hidden />
        {names[turn]}
      </p>
      <div
        className="grid grid-cols-7 gap-2"
        role="group"
        aria-label={t.lobby.connect}
      >
        {Array.from({ length: COLS }, (_, col) => {
          const land = landingRow(board, col);
          const open = land !== null && !over;
          return (
            <button
              key={col}
              type="button"
              aria-label={fill(t.connect.column, { n: col + 1 })}
              disabled={!open}
              className="focus-visible:ring-accent flex flex-col gap-2 rounded-2xl focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default"
              onClick={() => play(col)}
              onPointerEnter={() => setHover(col)}
              onPointerLeave={() => setHover(null)}
            >
              <ArrowDown
                className={`mx-auto size-5 ${open ? "text-primary-foreground" : "text-primary-foreground/0"}`}
                strokeWidth={2.5}
                aria-hidden
              />
              {Array.from({ length: ROWS }, (_, row) => {
                const occupant = board[row]?.[col] ?? null;
                const preview =
                  occupant === null && hover === col && land === row && open;
                const falling =
                  motion === "drop" && last?.row === row && last.col === col;
                const winning = line.some(
                  (slot) => slot.row === row && slot.col === col,
                );
                return (
                  <span
                    key={row}
                    className="bg-background hole-3d relative flex aspect-square items-center justify-center rounded-full text-[clamp(0.6rem,2.4vw,1.1rem)]"
                  >
                    {occupant ? (
                      <span
                        className={`disc-3d size-[82%] rounded-full ${discs[occupant]} ${falling ? "animate-drop-disc relative z-10" : winning ? "animate-pulse-target" : ""} ${winning ? "ring-primary-foreground ring-2" : ""}`}
                        style={
                          falling
                            ? ({
                                "--drop-from": `calc(${row + 1} * (-122% - 0.5rem) - 0.75rem)`,
                                "--drop-time": `${dropSeconds(row)}s`,
                              } as CSSProperties)
                            : undefined
                        }
                      />
                    ) : null}
                    {preview ? (
                      <span
                        className={`disc-3d size-[82%] rounded-full opacity-45 ${discs[turn]}`}
                      />
                    ) : null}
                  </span>
                );
              })}
            </button>
          );
        })}
      </div>
    </div>
  );
}
