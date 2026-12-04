import type { Hit } from "../logic/engine";

export function hitLabel(hit: Hit, words: { bull: string; miss: string }) {
  if (hit.ring === "bull") return words.bull;
  if (hit.ring === "outer-bull") return "25";
  if (hit.ring === "miss") return words.miss;
  if (hit.ring === "treble") return `T${hit.segment}`;
  if (hit.ring === "double") return `D${hit.segment}`;
  return String(hit.segment);
}

export function isBigHit(hit: Hit) {
  return hit.ring === "treble" || hit.ring === "double" || hit.ring === "bull";
}
