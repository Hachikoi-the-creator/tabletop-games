import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { createCheckers } from "../logic/engine";
import { useCheckers } from "../store";
import { CheckersGame } from "./CheckersGame";

describe("CheckersGame", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useCheckers.setState({
      ...createCheckers(),
      locked: false,
      flipped: false,
      gameId: 0,
      pendingStart: false,
    });
  });

  it("moves a berry piece and passes the turn", async () => {
    const user = userEvent.setup();
    render(<CheckersGame onMenu={vi.fn()} />);
    expect(screen.getByTestId("turn")).toHaveTextContent("Berry's turn");
    await user.click(screen.getByRole("button", { name: "Berry at b6" }));
    await user.click(screen.getByRole("button", { name: "Move to c5" }));
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
  });

  it("asks who goes first and starts the chosen side", async () => {
    useCheckers.setState({ pendingStart: true });
    const user = userEvent.setup();
    render(<CheckersGame onMenu={vi.fn()} />);
    expect(
      screen.getByRole("dialog", { name: "Who goes first?" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pebble" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
    await user.click(screen.getByRole("button", { name: "New game" }));
    expect(
      screen.getByRole("dialog", { name: "Who goes first?" }),
    ).toBeInTheDocument();
  });
});
