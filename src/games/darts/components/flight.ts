import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion";
import type { Point } from "../logic/engine";
import { STUCK } from "./geometry";

const FLIGHT_S = 0.46;
const MAX_AIM_TILT = 32;

/** Puts the dart in the hand without animating. */
export function holdDart(dart: Element, hand: Point) {
  gsap.set(dart, {
    x: hand.x,
    y: hand.y,
    xPercent: -50,
    transformOrigin: "50% 0%",
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
  });
}

/** A fresh dart rises into the hand. */
export function reloadDart(dart: Element, hand: Point) {
  holdDart(dart, hand);
  return gsap.fromTo(
    dart,
    { y: hand.y + 90, opacity: 0, rotation: -8 },
    {
      y: hand.y,
      opacity: 1,
      rotation: 0,
      duration: 0.42,
      delay: 0.18,
      ease: "back.out(1.8)",
    },
  );
}

export function stowDart(dart: Element) {
  return gsap.to(dart, { opacity: 0, duration: 0.15 });
}

/** Points the held dart at the reticle and draws it back the longer it is held. */
export function aimDart(dart: Element, hand: Point, target: Point, holdMs: number) {
  const angle =
    (Math.atan2(target.x - hand.x, hand.y - target.y) * 180) / Math.PI;
  gsap.set(dart, {
    rotation: Math.max(-MAX_AIM_TILT, Math.min(MAX_AIM_TILT, angle)),
    y: hand.y + Math.min(holdMs / 500, 1) * 16,
  });
}

type Flight = {
  dart: Element;
  board: Element;
  to: Point;
  tilt: number;
  arc: number;
  onImpact: () => void;
};

export function flyDart({ dart, board, to, tilt, arc, onImpact }: Flight) {
  const fromY = Number(gsap.getProperty(dart, "y"));
  const apex = Math.min(fromY, to.y) - arc;
  const rise = FLIGHT_S * 0.42;
  const timeline = gsap.timeline();
  timeline
    .to(dart, { y: fromY + 22, scaleY: 1.04, duration: 0.09, ease: "power2.out" })
    .addLabel("fly")
    .to(dart, { x: to.x, duration: FLIGHT_S, ease: "power1.out" }, "fly")
    .to(dart, { y: apex, duration: rise, ease: "power2.out" }, "fly")
    .to(
      dart,
      { y: to.y, duration: FLIGHT_S - rise, ease: "power2.in" },
      `fly+=${rise}`,
    )
    .to(
      dart,
      {
        scaleX: STUCK.scaleX,
        scaleY: STUCK.scaleY,
        duration: FLIGHT_S,
        ease: "power3.in",
      },
      "fly",
    )
    .to(dart, { rotation: tilt, duration: FLIGHT_S, ease: "sine.inOut" }, "fly")
    .call(() => {
      gsap.set(dart, { opacity: 0 });
      onImpact();
    })
    .fromTo(
      board,
      { x: 0, y: 0 },
      {
        keyframes: [
          { x: 3, y: -2, duration: 0.04 },
          { x: -2, y: 1, duration: 0.05 },
          { x: 1, y: 0, duration: 0.05 },
          { x: 0, y: 0, duration: 0.06 },
        ],
        ease: "power1.out",
      },
    );
  if (prefersReducedMotion()) timeline.timeScale(6);
  return timeline;
}
