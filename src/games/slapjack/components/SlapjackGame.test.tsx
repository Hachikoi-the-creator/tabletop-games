import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Card } from "@/lib/cards";
import { useSettings } from "@/store/settingsStore";
import { createSlapjack } from "../logic/engine";
import { useSlapjack } from "../store";
import { SlapjackGame } from "./SlapjackGame";

const c = (rank: Card["rank"]): Card => ({ rank, suit: "clubs" });

describe("SlapjackGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useSlapjack.setState({
      ...createSlapjack("dark"),
      piles: { dark: [c(11), c(4)], light: [c(6), c(7)] },
      gameId: 0,
      pendingStart: false,
    });
  });

  it("turns a jack and lets the quicker player slap it", async () => {
    const user = userEvent.setup();
    render(<SlapjackGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Berry's pile, 2 cards" }));
    expect(screen.getByRole("img", { name: /Jack of clubs/ })).toBeInTheDocument();
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
    await user.click(screen.getByRole("button", { name: "Pebble slaps" }));
    expect(screen.getByText("Pebble slapped the jack and takes the pile!")).toBeInTheDocument();
    expect(screen.getByText("Pebble: 3")).toBeInTheDocument();
  });

  it("charges a card for slapping anything else, using the keyboard", async () => {
    const user = userEvent.setup();
    useSlapjack.setState({ piles: { dark: [c(4), c(5)], light: [c(6), c(7)] } });
    render(<SlapjackGame onMenu={vi.fn()} />);
    await user.keyboard("s");
    await user.keyboard("l");
    expect(screen.getByText("Not a jack! Pebble gives a card away.")).toBeInTheDocument();
    expect(screen.getByText("Pebble: 1")).toBeInTheDocument();
    expect(screen.getByText("Berry: 2")).toBeInTheDocument();
  });
});
