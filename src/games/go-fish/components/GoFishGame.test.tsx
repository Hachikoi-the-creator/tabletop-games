import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Card } from "@/lib/cards";
import { useSettings } from "@/store/settingsStore";
import { createGoFish } from "../logic/engine";
import { useGoFish } from "../store";
import { GoFishGame } from "./GoFishGame";

const c = (rank: Card["rank"], suit: Card["suit"] = "spades"): Card => ({ rank, suit });

describe("GoFishGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useGoFish.setState({
      ...createGoFish("dark"),
      hands: { dark: [c(3), c(8)], light: [c(3, "hearts"), c(5, "hearts")] },
      pond: [c(9, "clubs"), c(10, "clubs")],
      books: { dark: [], light: [] },
      last: null,
      gameId: 0,
      pendingStart: false,
    });
  });

  it("hides the hand until the right player is ready", async () => {
    const user = userEvent.setup();
    render(<GoFishGame onMenu={vi.fn()} />);
    expect(screen.getByText("Pass the device to Berry")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ask for 3s" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show my cards" }));
    expect(screen.getByRole("button", { name: "Ask for 3s" })).toBeInTheDocument();
  });

  it("takes a matching card and keeps the turn, then goes fishing", async () => {
    const user = userEvent.setup();
    render(<GoFishGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Show my cards" }));
    await user.click(screen.getAllByRole("button", { name: "Ask for 3s" })[0] as HTMLElement);
    expect(screen.getByText("Pebble handed over 1.")).toBeInTheDocument();
    expect(screen.getByTestId("turn")).toHaveTextContent("Berry plays again");
    expect(screen.getAllByRole("button", { name: "Ask for 3s" })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Ask for 8s" }));
    expect(screen.getByText("Go fish!")).toBeInTheDocument();
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
    expect(screen.getByText("Pass the device to Pebble")).toBeInTheDocument();
  });
});
