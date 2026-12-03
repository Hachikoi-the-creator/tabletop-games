import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { Lobby } from "./Lobby";

describe("Lobby", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettings.setState({ locale: "en", sfx: false });
  });

  it("switches the clubhouse to Spanish", async () => {
    const user = userEvent.setup();
    render(<Lobby onPlay={vi.fn()} />);
    expect(
      screen.getByRole("heading", { name: "Tabletop Clubhouse" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Español" }));
    expect(
      screen.getByRole("heading", { name: "El Club de Mesa" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Damas")).toBeInTheDocument();
    expect(screen.getByText("Liebre y sabuesos")).toBeInTheDocument();
  });
});
