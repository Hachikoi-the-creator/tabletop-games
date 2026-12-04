import { fill, useMessages } from "@/i18n";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { FirstPlayerDialog } from "@/components/game/FirstPlayerDialog";
import { GameShell } from "@/components/game/GameShell";
import { type Player } from "../logic/engine";
import { SLAPJACK_SIDES, useSlapjack } from "../store";
import { SlapjackBoard } from "./SlapjackBoard";
import { SLAPJACK_KEYS } from "./keys";
import { usePlayerNames } from "@/hooks/usePlayerNames";

type SlapjackGameProps = {
  onMenu: () => void;
};

const BOTH: readonly Player[] = ["dark", "light"];
const ONLY: Record<Player, readonly Player[]> = { dark: ["dark"], light: ["light"] };

export function SlapjackGame({ onMenu }: SlapjackGameProps) {
  const t = useMessages();
  const players = usePlayerNames();
  const { mySide } = useOnlineSeat(SLAPJACK_SIDES);
  const turn = useSlapjack((state) => state.turn);
  const winner = useSlapjack((state) => state.winner);
  const gameId = useSlapjack((state) => state.gameId);
  const pendingStart = useSlapjack((state) => state.pendingStart);
  const newGame = useSlapjack((state) => state.newGame);
  const begin = useSlapjack((state) => state.begin);
  const names: Record<Player, string> = {
    dark: players.dark,
    light: players.light,
  };

  const win = winner
    ? {
        title: fill(t.common.winTitle, { name: names[winner] }),
        body: fill(t.slapjack.win, { name: names[winner] }),
      }
    : null;

  return (
    <>
      <GameShell
        online={mySide ? { you: names[mySide] } : undefined}
        title={t.lobby.slapjack}
        turn={fill(t.common.turn, { name: names[turn] })}
        tone={turn === "dark" ? "primary" : "secondary"}
        detail={
          mySide
            ? t.online.together
            : fill(t.slapjack.keys, {
                darkFlip: SLAPJACK_KEYS.dark.flip.toUpperCase(),
                darkSlap: SLAPJACK_KEYS.dark.slap.toUpperCase(),
                lightFlip: SLAPJACK_KEYS.light.flip.toUpperCase(),
                lightSlap: SLAPJACK_KEYS.light.slap.toUpperCase(),
 berry: players.dark,
 pebble: players.light,
              })
        }
        busy={pendingStart}
        canUndo={false}
        onUndo={() => undefined}
        onNewGame={newGame}
        onMenu={onMenu}
        rules={t.slapjack.rules}
        win={pendingStart ? null : win}
      >
        <SlapjackBoard key={gameId} mine={mySide ? ONLY[mySide] : BOTH} />
      </GameShell>
      <FirstPlayerDialog
        open={pendingStart}
        choices={[
          { id: "dark", label: players.dark },
          { id: "light", label: players.light },
        ]}
        onChoose={(id) => begin(id === "light" ? "light" : "dark")}
      />
    </>
  );
}
