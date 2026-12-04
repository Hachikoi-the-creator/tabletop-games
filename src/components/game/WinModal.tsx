import { useMessages } from "@/i18n";
import { Button } from "@/components/ui/Button";
import { Confetti } from "./Confetti";

type WinModalProps = {
  title: string;
  body: string;
  onRematch: () => void;
  onMenu: () => void;
};

export function WinModal({ title, body, onRematch, onMenu }: WinModalProps) {
  const t = useMessages();
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-card relative overflow-hidden rounded-3xl px-5 py-4 text-center shadow-md"
    >
      <Confetti />
      <h2 className="font-display relative text-3xl">{title}</h2>
      <p className="text-muted-foreground relative mt-1">{body}</p>
      <div className="relative mt-4 flex flex-wrap justify-center gap-2">
        <Button onClick={onRematch}>{t.common.rematch}</Button>
        <Button variant="secondary" onClick={onMenu}>
          {t.common.menu}
        </Button>
      </div>
    </div>
  );
}
