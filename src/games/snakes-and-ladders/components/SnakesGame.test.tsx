import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { createSnakes } from "../logic/engine";
import { useSnakes } from "../store";
import { SnakesGame } from "./SnakesGame";

describe("SnakesGame", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useSnakes.setState({
      ...createSnakes(),
      gameId: 0,
      pendingStart: false,
      locked: false,
      rollId: 0,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rolls the die, moves the token, and passes the turn", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.4);
    const user = userEvent.setup();
    render(<SnakesGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Roll the die" }));
    expect(screen.getByRole("img", { name: "Berry: 3" })).toBeInTheDocument();
    expect(screen.getByTestId("turn")).toHaveTextContent("Pebble's turn");
    expect(screen.getByTestId("turn")).toHaveTextContent("Berry rolled 3");
    expect(screen.getByRole("button", { name: "Roll the die" })).toBeEnabled();
  });

  it("climbs a ladder from the first square", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = userEvent.setup();
    render(<SnakesGame onMenu={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Roll the die" }));
    expect(screen.getByRole("img", { name: "Berry: 38" })).toBeInTheDocument();
    expect(screen.getByTestId("turn")).toHaveTextContent("Up a ladder to 38!");
  });
});
