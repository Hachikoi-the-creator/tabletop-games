import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Card } from "@/lib/cards";
import { useSettings } from "@/store/settingsStore";
import { createSpeed } from "../logic/engine";
import { useSpeed } from "../store";
import { SpeedGame } from "./SpeedGame";

const c = (rank: Card["rank"], suit: Card["suit"] = "hearts"): Card => ({ rank, suit });

describe("SpeedGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useSpeed.setState({
      ...createSpeed(),
      hands: { dark: [c(9, "clubs")], light: [c(6), c(10)] },
      draws: { dark: [c(2, "clubs")], light: [c(3)] },
      centers: [[c(5, "spades")], [c(12, "spades")]],
      sides: [[c(8, "diamonds")], [c(1, "diamonds")]],
      gameId: 0,
      pendingStart: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("plays a neighbouring card and refills the hand", async () => {
    const user = userEvent.setup();
    render(<SpeedGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Play 6 of hearts" }));
    expect(screen.getByRole("img", { name: "Center pile, 6 of hearts" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play 3 of hearts" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play 9 of clubs" })).toBeDisabled();
  });

  it("turns the side stacks when nobody can play", () => {
    vi.useFakeTimers();
    useSpeed.setState({ hands: { dark: [c(9, "clubs")], light: [c(9)] } });
    render(<SpeedGame onMenu={vi.fn()} />);
    expect(screen.getByText("Nobody can play. Turning the side stacks…")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByRole("img", { name: "Center pile, 8 of diamonds" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Center pile, Ace of diamonds" })).toBeInTheDocument();
  });
});
