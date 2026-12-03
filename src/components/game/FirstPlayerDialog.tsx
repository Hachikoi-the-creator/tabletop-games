import { useMessages } from "@/i18n";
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
};

export function FirstPlayerDialog({
  open,
  choices,
  onChoose,
}: FirstPlayerDialogProps) {
  const t = useMessages();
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
      </div>
    </Modal>
  );
}
