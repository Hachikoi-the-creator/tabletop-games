import { useState } from "react";
import { ArrowDown } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { COLS, ROWS, landingRow, type Player } from "../logic/engine";
import { useConnect } from "../store";

const discs: Record<Player, string> = {
  dark: "bg-primary",
  light: "bg-accent",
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
  const [hover, setHover] = useState<number | null>(null);
  const names = { dark: t.players.berry, light: t.players.pebble };
  const over = Boolean(winner) || draw;

  return (
    <div className="bg-secondary rounded-[2rem] p-3 shadow-xl sm:p-4">
      <p className="font-display text-primary-foreground flex items-center justify-center gap-2 pb-3">
        <span className={`size-3 rounded-full ${discs[turn]}`} aria-hidden />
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
                    className="bg-background relative flex aspect-square items-center justify-center rounded-full"
                  >
                    {occupant ? (
                      <span
                        className={`size-[82%] rounded-full shadow-sm ${discs[occupant]} ${falling ? "animate-drop-disc" : ""} ${winning ? "ring-accent ring-2" : ""}`}
                      />
                    ) : null}
                    {preview ? (
                      <span
                        className={`size-[82%] rounded-full opacity-50 ${discs[turn]}`}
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
