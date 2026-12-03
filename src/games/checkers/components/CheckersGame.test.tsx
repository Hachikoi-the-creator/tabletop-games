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
    useSettings.setState({ locale: "en", sfx: false });
    useCheckers.setState({
      ...createCheckers(),
      locked: false,
      flipped: false,
      gameId: 0,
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
});
