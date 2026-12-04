import { useEffect } from "react";
import { useOnline } from "@/store/onlineStore";

/**
 * Deals a fresh game whenever one is waiting, for games with no choice of who
 * starts. In an online room only the host deals, and the guest receives the table.
 */
export function useAutoDeal(pending: boolean, deal: () => void) {
  const guest = useOnline(
    (state) => state.mode === "online" && state.code !== null && state.seat !== 0,
  );
  useEffect(() => {
    if (pending && !guest) deal();
  }, [pending, guest, deal]);
}
