type TurnIndicatorProps = {
  label: string;
  tone: "primary" | "secondary" | "accent";
  detail?: string;
};

const tones = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  accent: "bg-accent",
};

export function TurnIndicator({ label, tone, detail }: TurnIndicatorProps) {
  return (
    <div
      className="flex items-center gap-3"
      data-testid="turn"
      aria-live="polite"
    >
      <span className={`size-4 rounded-full ${tones[tone]}`} aria-hidden />
      <div>
        <p className="font-display text-xl leading-none">{label}</p>
        {detail ? (
          <p className="text-muted-foreground mt-1 text-sm">{detail}</p>
        ) : null}
      </div>
    </div>
  );
}
