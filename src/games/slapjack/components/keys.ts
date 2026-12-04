import type { Player } from "../logic/engine";

export const SLAPJACK_KEYS: Record<Player, { flip: string; slap: string }> = {
  dark: { flip: "s", slap: "a" },
  light: { flip: "k", slap: "l" },
};
