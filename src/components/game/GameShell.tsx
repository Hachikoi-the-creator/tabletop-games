import { useState } from "react";
import type { ReactNode } from "react";
import {
  BookOpen,
  FlipVertical2,
  House,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { usePlayerNames } from "@/hooks/usePlayerNames";
import { useSettings } from "@/store/settingsStore";
import { Button } from "@/components/ui/Button";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Modal } from "@/components/ui/Modal";
import { RoomBadge } from "@/components/online/RoomBadge";
import { Scoreboard } from "./Scoreboard";
import { TurnIndicator } from "./TurnIndicator";
import { WinModal } from "./WinModal";

type GameShellProps = {
  title: string;
  turn: string;
  tone: "primary" | "secondary" | "accent";
  detail?: string;
  busy: boolean;
  canUndo: boolean;
  onUndo: () => void;
  onNewGame: () => void;
  onMenu: () => void;
  onFlip?: () => void;
  /** Rule lines. `{berry}` and `{pebble}` become the players' names. */
  rules: string[];
  extra?: ReactNode;
  win: { title: string; body: string } | null;
  /**
   * Set in an online room: who this device plays and whether it may move now.
   * Leave `mine` out for games where both players act at once.
   */
  online?: { you: string; mine?: boolean };
  children: ReactNode;
};

export function GameShell({
  title,
  turn,
  tone,
  detail,
  busy,
  canUndo,
  onUndo,
  onNewGame,
  onMenu,
  onFlip,
  rules,
  extra,
  win,
  online,
  children,
}: GameShellProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const waiting = online?.mine === false;
  const turnDetail =
    online?.mine !== undefined
      ? [online.mine ? t.online.yourTurn : t.online.theirTurn, detail]
        .filter(Boolean)
        .join(" · ")
    : detail;
  const sfx = useSettings((state) => state.sfx);
  const toggleSfx = useSettings((state) => state.toggleSfx);
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-4 px-4 py-6">
      <section className="flex min-w-0 flex-col gap-4">
        <header className="bg-background/85 sticky top-0 z-30 -mx-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 backdrop-blur">
          <div>
            <p className="text-muted-foreground text-sm">{t.appName}</p>
            <h1 className="font-display text-3xl">{title}</h1>
          </div>
          <Scoreboard />
          <div className="flex flex-wrap items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Button
              variant={sfx ? "secondary" : "ghost"}
              aria-pressed={sfx}
              onClick={toggleSfx}
            >
              {sfx ? (
                <Volume2 className="size-4" aria-hidden />
              ) : (
                <VolumeX className="size-4" aria-hidden />
              )}
              {t.sound}
            </Button>
          </div>
        </header>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={onUndo} disabled={!canUndo || busy}>
            <Undo2 className="size-4" aria-hidden />
            {t.common.undo}
          </Button>
          <Button variant="ghost" onClick={onNewGame}>
            <RotateCcw className="size-4" aria-hidden />
            {t.common.newGame}
          </Button>
          {onFlip ? (
            <Button variant="ghost" onClick={onFlip}>
              <FlipVertical2 className="size-4" aria-hidden />
              {t.common.flip}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={() => setRulesOpen(true)}>
            <BookOpen className="size-4" aria-hidden />
            {t.common.rules}
          </Button>
          <Button variant="secondary" onClick={onMenu}>
            <House className="size-4" aria-hidden />
            {t.common.menu}
          </Button>
        </div>
        {online ? <RoomBadge you={online.you} /> : null}
        {extra}
        {win ? (
          <WinModal
            title={win.title}
            body={win.body}
            onRematch={onNewGame}
            onMenu={onMenu}
          />
        ) : (
          <TurnIndicator label={turn} tone={tone} detail={turnDetail} />
        )}
        <div
          className={busy || waiting ? "pointer-events-none" : undefined}
          aria-busy={waiting || undefined}
        >
          {children}
        </div>
      </section>
      <Modal
        open={rulesOpen}
        title={t.common.rules}
        onClose={() => setRulesOpen(false)}
      >
        <ol className="text-muted-foreground flex list-decimal flex-col gap-2 pl-5 text-sm">
          {rules.map((rule) => (
            <li key={rule}>
              {fill(rule, { berry: players.dark, pebble: players.light })}
            </li>
          ))}
        </ol>
        <Button
          className="mt-5"
          variant="ghost"
          onClick={() => setRulesOpen(false)}
        >
          {t.common.close}
        </Button>
      </Modal>
    </main>
  );
}
