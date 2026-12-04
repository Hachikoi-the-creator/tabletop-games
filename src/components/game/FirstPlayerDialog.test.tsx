import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useOnline } from "@/store/onlineStore";
import { useSettings } from "@/store/settingsStore";
import { FirstPlayerDialog } from "./FirstPlayerDialog";

const choices = [
  { id: "dark", label: "Berry" },
  { id: "light", label: "Pebble" },
];

describe("FirstPlayerDialog", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useOnline.setState({ mode: "local", code: null, seat: null, peer: false });
  });

  it("starts with the picked side", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(<FirstPlayerDialog open choices={choices} onChoose={onChoose} />);
    await user.click(screen.getByRole("button", { name: "Pebble" }));
    expect(onChoose).toHaveBeenCalledWith("light");
  });

  it("lets chance pick either side", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    const rolls = [0, 0.99];
    render(
      <FirstPlayerDialog
        open
        choices={choices}
        onChoose={onChoose}
        random={() => rolls.shift() ?? 0}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Random" }));
    await user.click(screen.getByRole("button", { name: "Random" }));
    expect(onChoose.mock.calls).toEqual([["dark"], ["light"]]);
  });

  it("shows the guest a waiting note instead of the choices", () => {
    useOnline.setState({ mode: "online", code: "ABCD", seat: 1 });
    render(<FirstPlayerDialog open choices={choices} onChoose={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Random" })).not.toBeInTheDocument();
    expect(screen.getByText("Waiting for the room host to pick who starts.")).toBeInTheDocument();
  });
});
