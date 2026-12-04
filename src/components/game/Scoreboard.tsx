import { RotateCcw } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { usePlayerNames } from "@/hooks/usePlayerNames";
import { useOnline } from "@/store/onlineStore";
import { usePlayers } from "@/store/playersStore";

function Entry({
  name,
  wins,
  tone,
}: {
  name: string;
  wins: number;
  tone: "text-primary" | "text-secondary";
}) {
  const t = useMessages();
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className={`piece-3d size-3 shrink-0 rounded-full ${tone}`} aria-hidden />
      <span className="max-w-[8rem] truncate" aria-hidden>
        {name}
      </span>
      <span
        key={wins}
        className="font-display animate-pop text-xl tabular-nums"
        aria-hidden
      >
        {wins}
      </span>
      <span className="sr-only">{fill(wins === 1 ? t.score.win : t.score.wins, { name, n: wins })}</span>
    </span>
  );
}

/** Wins for both players across every game, for this device or for the current room. */
export function Scoreboard() {
  const t = useMessages();
  const names = usePlayerNames();
  const online = useOnline((state) => state.mode === "online" && state.code !== null);
  const tally = usePlayers((state) => (online ? state.roomScore : state.localScore));
  const resetScore = usePlayers((state) => state.resetScore);
  const played = tally.wins[0] + tally.wins[1] + tally.draws > 0;

  return (
    <div
      role="group"
      aria-label={t.score.label}
      data-testid="scoreboard"
      className="bg-card tile-3d flex max-w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-sm"
    >
      <Entry name={names.dark} wins={tally.wins[0]} tone="text-primary" />
      <span className="text-muted-foreground shrink-0 text-xs" title={t.score.draws}>
        <span aria-hidden>{tally.draws}</span>
        <span className="sr-only">{tally.draws === 1
            ? t.score.drawOne
            : fill(t.score.drawsCount, { n: tally.draws })}</span>
      </span>
      <Entry name={names.light} wins={tally.wins[1]} tone="text-secondary" />
      {played ? (
        <button
          type="button"
          onClick={resetScore}
          aria-label={t.score.reset}
          title={t.score.reset}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-accent rounded-full p-1 focus-visible:ring-2 focus-visible:outline-none"
        >
          <RotateCcw className="size-3.5" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
