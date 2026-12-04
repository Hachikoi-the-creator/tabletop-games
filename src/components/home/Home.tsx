import { useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, DoorOpen, Globe, Plus, Smartphone } from "lucide-react";
import { useMessages } from "@/i18n";
import { CODE_LENGTH, normalizeCode } from "@/lib/net/protocol";
import { useOnline } from "@/store/onlineStore";
import { useSettings } from "@/store/settingsStore";
import { Button } from "@/components/ui/Button";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BunnyFace, RoundFace } from "@/components/game/faces";

function ModeCard({
  title,
  hint,
  icon,
  onClick,
}: {
  title: string;
  hint: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-card surface-raised focus-visible:ring-accent flex flex-col gap-4 rounded-3xl p-6 text-left transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:outline-none"
    >
      <span className="flex h-20 items-end gap-2">{icon}</span>
      <span>
        <span className="font-display block text-2xl">{title}</span>
        <span className="text-muted-foreground mt-1 block">{hint}</span>
      </span>
    </button>
  );
}

function OnlineSetup() {
  const t = useMessages();
  const status = useOnline((state) => state.status);
  const error = useOnline((state) => state.error);
  const createRoom = useOnline((state) => state.createRoom);
  const joinRoom = useOnline((state) => state.joinRoom);
  const backHome = useOnline((state) => state.backHome);
  const [code, setCode] = useState("");
  const busy = status === "connecting" || status === "reconnecting";
  const ready = code.length === CODE_LENGTH;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="ghost" onClick={backHome} disabled={busy}>
          <ArrowLeft className="size-4" aria-hidden />
          {t.online.back}
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="bg-card surface-raised flex flex-col gap-4 rounded-3xl p-6">
          <div>
            <h2 className="font-display text-2xl">{t.online.create}</h2>
            <p className="text-muted-foreground mt-1">{t.online.createHint}</p>
          </div>
          <Button className="self-start" onClick={createRoom} disabled={busy}>
            <Plus className="size-4" aria-hidden />
            {t.online.create}
          </Button>
        </section>
        <form
          className="bg-card surface-raised flex flex-col gap-4 rounded-3xl p-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) joinRoom(code);
          }}
        >
          <div>
            <h2 className="font-display text-2xl">{t.online.join}</h2>
            <p className="text-muted-foreground mt-1">{t.online.joinHint}</p>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-muted-foreground text-sm">
              {t.online.code}
            </span>
            <input
              value={code}
              onChange={(event) => setCode(normalizeCode(event.target.value))}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={CODE_LENGTH}
              placeholder="ABCD"
              className="bg-muted hole-3d font-display focus-visible:ring-accent w-full rounded-2xl px-4 py-3 text-center text-3xl tracking-[0.4em] uppercase focus-visible:ring-2 focus-visible:outline-none"
            />
          </label>
          <Button type="submit" className="self-start" disabled={!ready || busy}>
            <DoorOpen className="size-4" aria-hidden />
            {t.online.join}
          </Button>
        </form>
      </div>
      <p className="text-muted-foreground min-h-6 text-center" aria-live="polite">
        {busy ? t.online.connecting : error ? t.online.errors[error] : ""}
      </p>
    </div>
  );
}

export function Home() {
  const t = useMessages();
  const mode = useOnline((state) => state.mode);
  const chooseLocal = useOnline((state) => state.chooseLocal);
  const chooseOnline = useOnline((state) => state.chooseOnline);
  const sfx = useSettings((state) => state.sfx);
  const toggleSfx = useSettings((state) => state.toggleSfx);

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-3xl flex-col gap-8 overflow-hidden px-4 py-8">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="bg-primary/20 animate-drift absolute -top-16 -left-16 size-64 rounded-full blur-3xl" />
        <div className="bg-secondary/20 animate-drift absolute right-0 bottom-0 size-72 rounded-full blur-3xl" />
      </div>
      <header className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl">{t.appName}</h1>
          <p className="text-muted-foreground mt-2 text-lg">{t.online.title}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <Button
            variant={sfx ? "secondary" : "ghost"}
            aria-pressed={sfx}
            onClick={toggleSfx}
          >
            {t.sound}
          </Button>
        </div>
      </header>
      <div className="relative">
        {mode === "online" ? (
          <OnlineSetup />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <ModeCard
              title={t.online.local}
              hint={t.online.localHint}
              onClick={chooseLocal}
              icon={
                <>
                  <Smartphone
                    className="text-muted-foreground size-14"
                    aria-hidden
                  />
                  <span className="text-primary block size-14">
                    <RoundFace />
                  </span>
                </>
              }
            />
            <ModeCard
              title={t.online.online}
              hint={t.online.onlineHint}
              onClick={chooseOnline}
              icon={
                <>
                  <span className="text-primary block size-14">
                    <RoundFace />
                  </span>
                  <Globe className="text-secondary size-12" aria-hidden />
                  <span className="text-accent block size-14">
                    <BunnyFace />
                  </span>
                </>
              }
            />
          </div>
        )}
      </div>
    </main>
  );
}
