import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { createChess } from "../logic/engine";
import { useChess } from "../store";
import { ChessGame } from "./ChessGame";

async function move(user: ReturnType<typeof userEvent.setup>, piece: string, to: string) {
  await user.click(screen.getByRole("gridcell", { name: piece }));
  await user.click(screen.getByRole("gridcell", { name: to }));
}

describe("ChessGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useChess.setState({ ...createChess(), gameId: 0, flipped: false });
  });

  it("lets Pebble open and records the move", async () => {
    const user = userEvent.setup();
    render(<ChessGame onMenu={vi.fn()} />);
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
    await user.click(screen.getByRole("gridcell", { name: "Pebble pawn on e2" }));
    expect(screen.getByRole("gridcell", { name: "Move to e3" })).toBeInTheDocument();
    await user.click(screen.getByRole("gridcell", { name: "Move to e4" }));
    expect(screen.getByRole("gridcell", { name: "Pebble pawn on e4" })).toBeInTheDocument();
    expect(screen.getByTestId("turn")).toHaveTextContent("Berry's turn");
    expect(screen.getByText("e4")).toBeInTheDocument();
  });

  it("ignores the rival's pieces", async () => {
    const user = userEvent.setup();
    render(<ChessGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("gridcell", { name: "Berry pawn on e7" }));
    expect(screen.queryByRole("gridcell", { name: "Move to e5" })).not.toBeInTheDocument();
  });

  it("announces checkmate", async () => {
    const user = userEvent.setup();
    render(<ChessGame onMenu={vi.fn()} />);
    await move(user, "Pebble pawn on f2", "Move to f3");
    await move(user, "Berry pawn on e7", "Move to e5");
    await move(user, "Pebble pawn on g2", "Move to g4");
    await move(user, "Berry queen on d8", "Move to h4");
    expect(screen.getByRole("heading", { name: "Berry wins" })).toBeInTheDocument();
    expect(screen.getByText("Checkmate. Berry wins.")).toBeInTheDocument();
  });
});
