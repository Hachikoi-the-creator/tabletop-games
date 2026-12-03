import { useLayoutEffect, useRef } from "react";
import { isAnimation, prefersReducedMotion } from "@/lib/motion";

type Travel = (element: HTMLElement, from: string, to: string) => unknown;

export function useTravel(token: string, onArrive: () => void, travel: Travel) {
  const ref = useRef<HTMLDivElement>(null);
  const tokenRef = useRef(token);
  const arriveRef = useRef(onArrive);
  const travelRef = useRef(travel);

  useLayoutEffect(() => {
    arriveRef.current = onArrive;
    travelRef.current = travel;
  });

  useLayoutEffect(() => {
    const element = ref.current;
    const from = tokenRef.current;
    if (!element || from === token) return;

    let cancelled = false;
    let finished = false;
    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      tokenRef.current = token;
      arriveRef.current();
    };

    if (prefersReducedMotion()) {
      finish();
      return;
    }

    let animation: { cancel: () => void } | undefined;
    try {
      const started = travelRef.current(element, from, token);
      if (isAnimation(started)) animation = started;
      if (!animation) {
        finish();
        return;
      }
      void Promise.resolve(animation).then(finish, finish);
    } catch {
      finish();
    }

    return () => {
      cancelled = true;
      animation?.cancel();
    };
  }, [token]);

  return ref;
}
