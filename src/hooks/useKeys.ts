import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * Calls a handler for single-key shortcuts, ignoring repeats and typing in
 * form fields. Keys are matched against `KeyboardEvent.key`, lowercased.
 */
export function useKeys(handlers: Record<string, () => void>, enabled = true) {
  const ref = useRef(handlers);

  useLayoutEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [role=dialog]")) return;
      const handler = ref.current[event.key.toLowerCase()];
      if (!handler) return;
      event.preventDefault();
      handler();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
