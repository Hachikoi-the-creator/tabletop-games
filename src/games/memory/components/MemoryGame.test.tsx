import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { ICONS, createMemory } from "../logic/engine";
import { useMemory } from "../store";
import { MemoryGame } from "./MemoryGame";

describe("MemoryGame", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useMemory.setState({
      ...createMemory("dark", [...ICONS, ...ICONS]),
      gameId: 0,
      pendingStart: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the animal on a flipped card and keeps a found pair", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<MemoryGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Card 1" }));
    expect(screen.getByRole("button", { name: "Card 1, giraffe" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Card 9" }));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("button", { name: "Card 9, giraffe" })).toBeDisabled();
    expect(useMemory.getState().scores.dark).toBe(1);
  });

  it("passes the turn after a miss", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<MemoryGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Card 1" }));
    await user.click(screen.getByRole("button", { name: "Card 2" }));
    expect(screen.getByRole("button", { name: "Card 2, penguin" })).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
  });
});
