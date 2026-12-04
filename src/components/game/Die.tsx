type DieProps = {
  value: number;
  /** Changes on every roll to replay the tumble. */
  rollId: number;
  className?: string;
  /** Read by screen readers. Leave out when the die is decoration. */
  label?: string;
};

/** Pip positions on a 3×3 grid, numbered 0–8 left to right, top to bottom. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function Die({ value, rollId, className = "size-16", label }: DieProps) {
  const pips = PIPS[value] ?? [];
  return (
    <span
      key={rollId}
      className={`bg-card tile-3d grid shrink-0 grid-cols-3 grid-rows-3 gap-[8%] rounded-[22%] p-[16%] ${rollId > 0 ? "animate-tumble" : ""} ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {Array.from({ length: 9 }, (_, cell) => (
        <span
          key={cell}
          className={`rounded-full ${pips.includes(cell) ? "piece-3d text-foreground" : ""}`}
        />
      ))}
    </span>
  );
}
