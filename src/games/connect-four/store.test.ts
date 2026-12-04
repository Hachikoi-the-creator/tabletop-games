import { describe, expect, it } from "vitest";
import { ROWS } from "./logic/engine";
import { dropSeconds } from "./store";

describe("connect four drop", () => {
  it("takes longer to fall farther, but never drags", () => {
    const times = Array.from({ length: ROWS }, (_, row) => dropSeconds(row));
    times.slice(1).forEach((time, index) => expect(time).toBeGreaterThan(times[index] ?? 0));
    expect(times[0]).toBeGreaterThan(0.25);
    expect(times.at(-1)).toBeLessThan(0.7);
  });
});
