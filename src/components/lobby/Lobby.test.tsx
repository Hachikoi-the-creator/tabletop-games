import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "@/store/settingsStore";
import { Lobby } from "./Lobby";

describe("Lobby", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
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

  it("toggles dark mode", async () => {
    const user = userEvent.setup();
    render(<Lobby onPlay={vi.fn()} />);
    const toggle = screen.getByRole("button", { name: "Dark mode" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveClass("dark");
    await user.click(toggle);
    expect(document.documentElement).not.toHaveClass("dark");
  });
});
