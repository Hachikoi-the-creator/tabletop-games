import { fill, useMessages } from "@/i18n";
import { DARTS_PER_VISIT, visitTotal, type Dart } from "../logic/engine";
import { hitLabel, isBigHit } from "./hitLabel";

type DartsTallyProps = {
  darts: Dart[];
  name: string;
  bust: boolean;
};

export function DartsTally({ darts, name, bust }: DartsTallyProps) {
  const t = useMessages();
  const words = { bull: t.darts.bull, miss: t.darts.miss };
  const last = darts.at(-1);

  return (
    <div className="mt-3 flex flex-col items-center gap-2">
      <div className="flex items-center gap-2" data-testid="tally">
        {Array.from({ length: DARTS_PER_VISIT }, (_, index) => {
          const dart = darts[index];
          return (
            <span
              key={dart ? `hit-${index}` : `empty-${index}`}
              className={`font-display flex h-10 min-w-14 items-center justify-center rounded-2xl px-3 text-lg shadow-sm ${dart ? (isBigHit(dart.hit) ? "bg-accent text-accent-foreground animate-pop" : "bg-card animate-pop") : "bg-card/50 text-muted-foreground"}`}
            >
              {dart ? hitLabel(dart.hit, words) : "·"}
            </span>
          );
        })}
        <span
          className={`font-display min-w-16 text-xl ${bust ? "text-primary line-through" : ""}`}
        >
          = {visitTotal(darts)}
        </span>
      </div>
      <p className="text-muted-foreground text-center text-sm">
        {t.darts.hint}
      </p>
      <p className="sr-only" aria-live="polite">
        {last
          ? `${fill(t.darts.hitSay, { name, hit: hitLabel(last.hit, words) })}${bust ? ` ${t.darts.bust}` : ""}`
          : ""}
      </p>
    </div>
  );
}
