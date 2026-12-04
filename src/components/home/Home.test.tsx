import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useOnline } from "@/store/onlineStore";
import { usePlayers } from "@/store/playersStore";
import { useSettings } from "@/store/settingsStore";
import { Home } from "./Home";

describe("Home", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en", sfx: false, theme: "light" });
    useOnline.setState({
      mode: "choose",
      status: "idle",
      code: null,
      seat: null,
      peer: false,
      error: null,
    });
    usePlayers.setState({ localNames: ["", ""], myName: "", peerName: "" });
  });

  it("asks how to play and names both players on this device", async () => {
    const user = userEvent.setup();
    render(<Home />);
    expect(screen.getByText("How do you want to play?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /On this device/ }));
    expect(screen.getByText("Who's playing?")).toBeInTheDocument();
    expect(screen.getByLabelText("Player 1")).toHaveAttribute("placeholder", "Berry");
    await user.type(screen.getByLabelText("Player 1"), "  Ana ");
    await user.type(screen.getByLabelText("Player 2"), "Ben");
    await user.click(screen.getByRole("button", { name: "Let's play" }));
    expect(useOnline.getState().mode).toBe("local");
    expect(usePlayers.getState().localNames).toEqual(["Ana", "Ben"]);
  });

  it("keeps the default names when the fields stay empty", async () => {
    const user = userEvent.setup();
    render(<Home />);
    await user.click(screen.getByRole("button", { name: /On this device/ }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(useOnline.getState().mode).toBe("choose");
    await user.click(screen.getByRole("button", { name: /On this device/ }));
    await user.click(screen.getByRole("button", { name: "Let's play" }));
    expect(usePlayers.getState().localNames).toEqual(["", ""]);
  });

  it("asks for your name before going online", async () => {
    const user = userEvent.setup();
    useOnline.setState({ mode: "online" });
    render(<Home />);
    await user.type(screen.getByLabelText("Your name"), "Ana");
    expect(usePlayers.getState().myName).toBe("Ana");
  });

  it("offers to create a room or join one with a code", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Home />);
    await user.click(
      screen.getByRole("button", { name: /Online with a friend/ }),
    );
    rerender(<Home />);
    expect(
      screen.getAllByRole("button", { name: /Create a room/ }).length,
    ).toBeGreaterThan(0);
    const join = screen.getByRole("button", { name: "Join" });
    expect(join).toBeDisabled();
    await user.type(screen.getByLabelText("Room code"), "ab-c0d");
    expect(screen.getByLabelText("Room code")).toHaveValue("ABCD");
    expect(join).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(useOnline.getState().mode).toBe("choose");
  });

  it("explains why joining failed", async () => {
    const user = userEvent.setup();
    useOnline.setState({ mode: "online", error: "not-found" });
    render(<Home />);
    expect(screen.getByText("No room has that code.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(useOnline.getState().error).toBeNull();
  });
});
