import { useState } from "react";
import { Check, Copy, LogOut } from "lucide-react";
import { fill, useMessages } from "@/i18n";
import { useOnline } from "@/store/onlineStore";
import { Button } from "@/components/ui/Button";

type RoomBadgeProps = {
  /** Name of the side this device plays, shown inside a game. */
  you?: string;
};

export function RoomBadge({ you }: RoomBadgeProps) {
  const t = useMessages();
  const mode = useOnline((state) => state.mode);
  const code = useOnline((state) => state.code);
  const status = useOnline((state) => state.status);
  const peer = useOnline((state) => state.peer);
  const leaveRoom = useOnline((state) => state.leaveRoom);
  const [copied, setCopied] = useState(false);
  if (mode !== "online" || code === null) return null;

  const label =
    status === "reconnecting"
      ? t.online.reconnecting
      : status === "connecting"
        ? t.online.connecting
        : peer
          ? t.online.connected
          : t.online.waiting;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="bg-card tile-3d flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-2 text-sm"
      data-testid="room-badge"
    >
      <span className="flex items-center gap-1">
        <span className="font-display text-xl tracking-[0.25em]">{code}</span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? t.online.copied : t.online.copy}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-accent rounded-full p-1.5 focus-visible:ring-2 focus-visible:outline-none"
        >
          {copied ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
        </button>
      </span>
      <span className="flex items-center gap-2" aria-live="polite">
        <span
          className={`piece-3d size-2.5 rounded-full ${peer && status === "open" ? "text-secondary" : "text-accent animate-pulse-target"}`}
          aria-hidden
        />
        {label}
      </span>
      {you ? (
        <span className="text-muted-foreground">
          {fill(t.online.youAre, { name: you })}
        </span>
      ) : null}
      <Button variant="ghost" className="ml-auto" onClick={leaveRoom}>
        <LogOut className="size-4" aria-hidden />
        {t.online.leave}
      </Button>
    </div>
  );
}
