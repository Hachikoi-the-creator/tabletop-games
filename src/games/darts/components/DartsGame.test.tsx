import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { createDarts } from "../logic/engine";
import { useDarts } from "../store";
import { DartsGame } from "./DartsGame";

describe("DartsGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useDarts.setState({
      ...createDarts(),
      gameId: 0,
      pendingStart: true,
      flying: false,
      nextStart: 301,
    });
  });

  it("throws a dart with the keyboard and lands it on the board", async () => {
    const user = userEvent.setup();
    render(<DartsGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Pebble" }));
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");

    const oche = screen.getByRole("application", { name: /Dartboard/ });
    oche.focus();
    await user.keyboard("[Space>]");
    await user.keyboard("[/Space]");

    await waitFor(() => expect(useDarts.getState().darts).toHaveLength(1));
    const slots = within(screen.getByTestId("tally")).getAllByText(/./);
    expect(slots[0]).not.toHaveTextContent("·");
    expect(useDarts.getState().flying).toBe(false);
    expect(useDarts.getState().turn).toBe("light");
  });

  it("starts the next game on the chosen score", async () => {
    const user = userEvent.setup();
    render(<DartsGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Berry" }));
    await user.click(screen.getByRole("button", { name: "501" }));
    expect(screen.getByTestId("turn")).toHaveTextContent("Berry: 301");
    await user.click(screen.getByRole("button", { name: "New game" }));
    await user.click(screen.getByRole("button", { name: "Berry" }));
    expect(screen.getByTestId("turn")).toHaveTextContent("Berry: 501");
    expect(screen.getByTestId("to-go")).toHaveTextContent("501to go");
  });
});
