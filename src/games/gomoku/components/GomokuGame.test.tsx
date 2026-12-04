import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { createGomoku } from "../logic/engine";
import { useGomoku } from "../store";
import { GomokuGame } from "./GomokuGame";

describe("GomokuGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useGomoku.setState({ ...createGomoku(), gameId: 0, pendingStart: false });
  });

  it("places stones and passes the turn", async () => {
    const user = userEvent.setup();
    render(<GomokuGame onMenu={vi.fn()} />);
    expect(screen.getByTestId("turn")).toHaveTextContent("Berry's turn");
    await user.click(screen.getByRole("gridcell", { name: "Place at H8" }));
    expect(screen.getByRole("gridcell", { name: "Berry stone at H8" })).toBeDisabled();
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByRole("gridcell", { name: "Place at H8" })).toBeEnabled();
  });

  it("announces five in a row", async () => {
    const user = userEvent.setup();
    render(<GomokuGame onMenu={vi.fn()} />);
    for (const col of ["A", "B", "C", "D"]) {
      await user.click(screen.getByRole("gridcell", { name: `Place at ${col}1` }));
      await user.click(screen.getByRole("gridcell", { name: `Place at ${col}3` }));
    }
    await user.click(screen.getByRole("gridcell", { name: "Place at E1" }));
    expect(screen.getByRole("heading", { name: "Berry wins" })).toBeInTheDocument();
  });
});
