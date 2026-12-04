type TurnIndicatorProps = {
  label: string;
  tone: "primary" | "secondary" | "accent";
  detail?: string;
};

const tones = {
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  accent: "bg-accent text-accent-foreground",
};

export function TurnIndicator({ label, tone, detail }: TurnIndicatorProps) {
  return (
    <div
      key={label}
      className={`animate-pop rounded-3xl px-5 py-4 text-center shadow-md ${tones[tone]}`}
      data-testid="turn"
      aria-live="polite"
    >
      <p className="font-display text-3xl leading-none sm:text-4xl">{label}</p>
      {detail ? <p className="mt-2 text-sm opacity-90">{detail}</p> : null}
    </div>
  );
}
