import { animate, type JSAnimation } from "animejs";

export type Personality = "hop" | "bound" | "lumber";

export function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function hopElement(
  element: HTMLElement,
  dx: number,
  dy: number,
  personality: Personality,
) {
  const height =
    personality === "bound" ? 46 : personality === "lumber" ? 14 : 28;
  const peak = Math.min(dy, 0) - height;
  const duration =
    personality === "lumber" ? 520 : personality === "bound" ? 480 : 420;
  const tilt = personality === "hop" ? 0 : personality === "bound" ? 10 : 8;
  return animate(element, {
    x: { from: dx, to: 0, duration, ease: "inOutQuad" },
    y: [
      { from: dy, to: peak, duration: duration * 0.46, ease: "outQuad" },
      { to: 0, duration: duration * 0.54, ease: "outBounce" },
    ],
    rotate: tilt === 0 ? 0 : [0, -tilt, tilt * 0.4, 0],
    duration,
  });
}

export function placeStone(element: HTMLElement, x: number, y: number) {
  return animate(element, { x, y, duration: 0 });
}

export function slideStone(
  element: HTMLElement,
  x: number,
  y: number,
  duration: number,
) {
  return animate(element, {
    x: { to: x, duration, ease: "inOutQuad" },
    y: [
      { to: y - 18, duration: duration * 0.45, ease: "outQuad" },
      { to: y, duration: duration * 0.55, ease: "outBounce" },
    ],
    duration,
  });
}

export function isAnimation(value: unknown): value is JSAnimation {
  return typeof value === "object" && value !== null && "cancel" in value;
}
