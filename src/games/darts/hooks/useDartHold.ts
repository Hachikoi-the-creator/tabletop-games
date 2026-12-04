import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { swayAt, type Point } from "../logic/engine";

export type HoldFrame = {
  aim: Point;
  sway: Point;
  holdMs: number;
  holding: boolean;
};

export type HoldRelease = { aim: Point; holdMs: number; speed: number };

type HoldOptions = {
  enabled: boolean;
  /** Viewport coordinates to board space, or null when the board is not measurable. */
  toBoard: (clientX: number, clientY: number) => Point | null;
  onFrame: (frame: HoldFrame) => void;
  onRelease: (release: HoldRelease) => void;
  onCancel: () => void;
};

type Sample = { t: number; point: Point };

/** Fingers cover what they touch, so touch aims a little above the fingertip. */
const TOUCH_LIFT = 64;
const SPEED_WINDOW_MS = 100;
const KEY_STEP = 0.04;
const KEY_LIMIT = 1.3;

const arrows: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

function speedOf(samples: Sample[], now: number) {
  const recent = samples.filter((sample) => now - sample.t <= SPEED_WINDOW_MS);
  const first = recent[0];
  const last = recent.at(-1);
  if (!first || !last || last.t - first.t < 16) return 0;
  const distance = Math.hypot(
    last.point.x - first.point.x,
    last.point.y - first.point.y,
  );
  return distance / ((last.t - first.t) / 1000);
}

export function useDartHold(options: HoldOptions) {
  const [holding, setHolding] = useState(false);
  const optionsRef = useRef(options);
  const hold = useRef<{
    pointerId: number | null;
    lift: number;
    start: number;
    aim: Point;
    samples: Sample[];
  } | null>(null);
  const keyAim = useRef<Point>({ x: 0, y: 0 });

  useLayoutEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    if (!holding) return;
    let frame = 0;
    const tick = () => {
      const current = hold.current;
      if (!current) return;
      const holdMs = performance.now() - current.start;
      optionsRef.current.onFrame({
        aim: current.aim,
        sway: swayAt(holdMs),
        holdMs,
        holding: true,
      });
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [holding]);

  const begin = (aim: Point, pointerId: number | null, lift: number) => {
    const now = performance.now();
    hold.current = {
      pointerId,
      lift,
      start: now,
      aim,
      samples: [{ t: now, point: aim }],
    };
    setHolding(true);
  };

  const moveTo = (aim: Point) => {
    const current = hold.current;
    if (!current) return;
    current.aim = aim;
    current.samples = [
      ...current.samples.filter(
        (sample) => performance.now() - sample.t <= SPEED_WINDOW_MS * 2,
      ),
      { t: performance.now(), point: aim },
    ];
  };

  const finish = (throwIt: boolean) => {
    const current = hold.current;
    hold.current = null;
    setHolding(false);
    if (!current) return;
    if (!throwIt || !optionsRef.current.enabled) {
      optionsRef.current.onCancel();
      return;
    }
    const now = performance.now();
    optionsRef.current.onRelease({
      aim: current.aim,
      holdMs: now - current.start,
      speed: speedOf(current.samples, now),
    });
  };

  const pointAt = (event: ReactPointerEvent<HTMLElement>, lift: number) =>
    optionsRef.current.toBoard(event.clientX, event.clientY - lift);

  const bind = {
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      if (!optionsRef.current.enabled || hold.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const lift = event.pointerType === "touch" ? TOUCH_LIFT : 0;
      const aim = pointAt(event, lift);
      if (!aim) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      begin(aim, event.pointerId, lift);
    },
    onPointerMove(event: ReactPointerEvent<HTMLElement>) {
      const current = hold.current;
      if (!current || current.pointerId !== event.pointerId) return;
      const aim = pointAt(event, current.lift);
      if (aim) moveTo(aim);
    },
    onPointerUp(event: ReactPointerEvent<HTMLElement>) {
      const current = hold.current;
      if (!current || current.pointerId !== event.pointerId) return;
      const aim = pointAt(event, current.lift);
      if (aim) moveTo(aim);
      finish(true);
    },
    onPointerCancel(event: ReactPointerEvent<HTMLElement>) {
      if (hold.current?.pointerId === event.pointerId) finish(false);
    },
    onKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
      const step = arrows[event.key];
      if (step) {
        event.preventDefault();
        const size = event.shiftKey ? KEY_STEP / 4 : KEY_STEP;
        const next = {
          x: Math.max(-KEY_LIMIT, Math.min(KEY_LIMIT, keyAim.current.x + step.x * size)),
          y: Math.max(-KEY_LIMIT, Math.min(KEY_LIMIT, keyAim.current.y + step.y * size)),
        };
        keyAim.current = next;
        if (hold.current) moveTo(next);
        else
          optionsRef.current.onFrame({
            aim: next,
            sway: { x: 0, y: 0 },
            holdMs: 0,
            holding: false,
          });
        return;
      }
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (event.repeat || hold.current || !optionsRef.current.enabled) return;
      begin(keyAim.current, null, 0);
    },
    onKeyUp(event: ReactKeyboardEvent<HTMLElement>) {
      if (event.key !== " " && event.key !== "Enter") return;
      if (hold.current?.pointerId === null) finish(true);
    },
    onBlur() {
      if (hold.current?.pointerId === null) finish(false);
    },
  };

  return { holding, bind };
}
