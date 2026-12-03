import { useMessages } from "@/i18n";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Confetti } from "./Confetti";

type WinModalProps = {
  open: boolean;
  title: string;
  body: string;
  onRematch: () => void;
  onMenu: () => void;
};

export function WinModal({
  open,
  title,
  body,
  onRematch,
  onMenu,
}: WinModalProps) {
  const t = useMessages();
  return (
    <Modal open={open} title={title}>
      <Confetti />
      <p className="text-muted-foreground">{body}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={onRematch}>{t.common.rematch}</Button>
        <Button variant="ghost" onClick={onMenu}>
          {t.common.menu}
        </Button>
      </div>
    </Modal>
  );
}
