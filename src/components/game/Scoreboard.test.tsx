import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useOnline } from "@/store/onlineStore";
import { emptyTally, usePlayers } from "@/store/playersStore";
import { useSettings } from "@/store/settingsStore";
import { Scoreboard } from "./Scoreboard";

describe("Scoreboard", () => {
  beforeEach(() => {
    useSettings.setState({ locale: "en" });
    useOnline.setState({ mode: "local", code: null, seat: null, peer: false });
    usePlayers.setState({
      localNames: ["Ana", ""],
      myName: "",
      peerName: "",
      localScore: { wins: [2, 1], draws: 3 },
      roomScore: emptyTally(),
      roomCode: null,
    });
  });

  it("shows each player's wins and the draws", () => {
    render(<Scoreboard />);
    expect(screen.getByRole("group", { name: "Scoreboard" })).toBeInTheDocument();
    expect(screen.getByText("Ana: 2 wins")).toBeInTheDocument();
    expect(screen.getByText("Pebble: 1 win")).toBeInTheDocument();
    expect(screen.getByText("3 draws")).toBeInTheDocument();
  });

  it("can start the score over", async () => {
    const user = userEvent.setup();
    render(<Scoreboard />);
    await user.click(screen.getByRole("button", { name: "Reset scores" }));
    expect(usePlayers.getState().localScore).toEqual(emptyTally());
    expect(screen.queryByRole("button", { name: "Reset scores" })).not.toBeInTheDocument();
  });

  it("shows the room score with the host as player 1", () => {
    useOnline.setState({ mode: "online", code: "ABCD", seat: 1 });
    usePlayers.setState({
      myName: "Ben",
      peerName: "Ana",
      roomCode: "ABCD",
      roomScore: { wins: [0, 4], draws: 0 },
    });
    render(<Scoreboard />);
    expect(screen.getByText("Ana: 0 wins")).toBeInTheDocument();
    expect(screen.getByText("Ben: 4 wins")).toBeInTheDocument();
  });

  it("falls back to the default name while the friend's is unknown", () => {
    useOnline.setState({ mode: "online", code: "ABCD", seat: 0 });
    usePlayers.setState({ myName: "Ana", roomCode: "ABCD" });
    render(<Scoreboard />);
    expect(screen.getByText("Ana: 0 wins")).toBeInTheDocument();
    expect(screen.getByText("Pebble: 0 wins")).toBeInTheDocument();
  });
});
