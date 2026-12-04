import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { createSnakes } from "./logic/engine";
import { throwSeconds, useSnakes } from "./store";

describe("snakes store", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useSnakes.setState({ ...createSnakes(), gameId: 0, pendingStart: false, locked: false, rollId: 0 });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps every throw between two and three seconds", () => {
    expect(throwSeconds(0)).toBe(2);
    expect(throwSeconds(0.5)).toBe(2.5);
    expect(throwSeconds(1)).toBe(3);
    expect(throwSeconds(4)).toBe(3);
    expect(throwSeconds(-1)).toBe(2);
  });

  it("rolls a face and a throw length from chance", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0.4).mockReturnValueOnce(0.75);
    useSnakes.getState().roll();
    const state = useSnakes.getState();
    expect(state.last?.roll).toBe(3);
    expect(state.tumble).toBe(2.75);
    expect(state.rollId).toBe(1);
    expect(state.locked).toBe(true);
  });

  it("clamps a throw length that arrives from the other device", () => {
    useSnakes.getState().move(2, 9);
    expect(useSnakes.getState().tumble).toBe(3);
  });
});
