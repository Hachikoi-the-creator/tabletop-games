import { Dices, Hourglass } from "lucide-react";
import { useMessages } from "@/i18n";
import { useOnline } from "@/store/onlineStore";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type Choice = {
  id: string;
  label: string;
};

type FirstPlayerDialogProps = {
  open: boolean;
  choices: Choice[];
  onChoose: (id: string) => void;
  random?: () => number;
};

export function FirstPlayerDialog({
  open,
  choices,
  onChoose,
  random = Math.random,
}: FirstPlayerDialogProps) {
  const t = useMessages();
  const guest = useOnline(
    (state) =>
      state.mode === "online" && state.code !== null && state.seat !== 0,
  );
  if (guest)
    return (
      <Modal open={open} title={t.common.whoFirst}>
        <p className="text-muted-foreground flex items-center gap-2">
          <Hourglass className="size-4 animate-spin [animation-duration:3s]" aria-hidden />
          {t.online.hostChooses}
        </p>
      </Modal>
    );
  return (
    <Modal open={open} title={t.common.whoFirst}>
      <p className="text-muted-foreground">{t.common.whoFirstHint}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {choices.map((choice, index) => (
          <Button
            key={choice.id}
            variant={index === 0 ? "primary" : "secondary"}
            className="min-w-32"
            onClick={() => onChoose(choice.id)}
          >
            {choice.label}
          </Button>
        ))}
        <Button
          variant="ghost"
          className="min-w-32"
          disabled={choices.length === 0}
          onClick={() => {
            const index = Math.min(
              Math.floor(random() * choices.length),
              choices.length - 1,
            );
            const choice = choices[index];
            if (choice) onChoose(choice.id);
          }}
        >
          <Dices className="size-4" aria-hidden />
          {t.common.random}
        </Button>
      </div>
    </Modal>
  );
}
