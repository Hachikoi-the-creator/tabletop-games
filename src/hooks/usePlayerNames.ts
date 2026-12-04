import { fill, useMessages } from "@/i18n";
import { useOnline } from "@/store/onlineStore";
import { usePlayers } from "@/store/playersStore";

/**
 * The names to show for player 1 and player 2: what the players typed, or
 * Berry and Pebble. Online, player 1 is the room host.
 */
export function usePlayerNames() {
  const t = useMessages();
  const seat = useOnline((state) =>
    state.mode === "online" && state.code !== null ? state.seat : null,
  );
  const localNames = usePlayers((state) => state.localNames);
  const myName = usePlayers((state) => state.myName.trim());
  const peerName = usePlayers((state) => state.peerName);
  const typed =
    seat === null ? localNames : seat === 0 ? [myName, peerName] : [peerName, myName];
  const dark = typed[0] || t.players.berry;
  const light = typed[1] || t.players.pebble;
  return {
    dark,
    light,
    hounds: fill(t.players.role, { name: dark, role: t.players.hounds }),
    hare: fill(t.players.role, { name: light, role: t.players.hare }),
  };
}
