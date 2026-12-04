import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Card } from "@/lib/cards";
import { useSettings } from "@/store/settingsStore";
import { createWar } from "../logic/engine";
import { useWar } from "../store";
import { WarGame } from "./WarGame";

const c = (rank: Card["rank"], suit: Card["suit"] = "spades"): Card => ({ rank, suit });

describe("WarGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useWar.setState({
      ...createWar(),
      piles: { dark: [c(12), c(2)], light: [c(5, "hearts"), c(3, "hearts")] },
      gameId: 0,
      pendingStart: false,
      auto: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("deals a shuffled game when it opens", () => {
    useWar.setState({ pendingStart: true });
    render(<WarGame onMenu={vi.fn()} />);
    expect(useWar.getState().pendingStart).toBe(false);
    expect(useWar.getState().piles.dark).toHaveLength(26);
  });

  it("turns both cards and sweeps the round to the higher one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<WarGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Berry's pile, 2 cards" }));
    expect(screen.getByRole("img", { name: "Queen of spades" })).toBeInTheDocument();
    await user.keyboard("l");
    expect(screen.getByRole("img", { name: "5 of hearts" })).toBeInTheDocument();
    expect(screen.getByText("Berry takes 2 cards")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(screen.getByText("Berry: 3")).toBeInTheDocument();
    expect(screen.getByText("Pebble: 1")).toBeInTheDocument();
  });
});
