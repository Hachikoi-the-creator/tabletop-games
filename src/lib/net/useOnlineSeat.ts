import { useOnline } from "@/store/onlineStore";

/** Which side this device plays in an online room, or null when playing locally. */
export function useOnlineSeat<Side extends string>(sides: readonly [Side, Side]) {
  const seat = useOnline((state) =>
    state.mode === "online" && state.code !== null ? state.seat : null,
  );
  const peer = useOnline((state) => state.peer);
  return {
    online: seat !== null,
    host: seat === 0,
    peer,
    mySide: seat === null ? null : sides[seat],
  };
}
