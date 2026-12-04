import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useMessages } from "@/i18n";
import {
  SCATTER,
  releasePoint,
  swayAmount,
  type Point,
} from "../logic/engine";
import { useDartHold, type HoldFrame, type HoldRelease } from "../hooks/useDartHold";
import { useOnlineSeat } from "@/lib/net/useOnlineSeat";
import { DARTS_SIDES, useDarts } from "../store";
import { Dart } from "./Dart";
import { Dartboard } from "./Dartboard";
import { DartsTally } from "./DartsTally";
import { aimDart, flyDart, holdDart, reloadDart, stowDart } from "./flight";
import {
  STUCK,
  boardPercent,
  measureLayout,
  shownPoint,
  tiltFor,
  toArea,
  toBoard,
} from "./geometry";
import { hitLabel, isBigHit } from "./hitLabel";
import { usePlayerNames } from "@/hooks/usePlayerNames";

gsap.registerPlugin(useGSAP);

/** Dart size for phone, tablet, and desktop. Stuck darts and the hand dart must match so a landing is seamless. */
const DART_SIZE = "h-24 w-5 md:h-30 md:w-6 lg:h-34 lg:w-7";

function stuckTransform(point: Point) {
  return `translateX(-50%) rotate(${tiltFor(point)}deg) scale(${STUCK.scaleX}, ${STUCK.scaleY})`;
}

export function DartsBoard() {
  const t = useMessages();
  const players = usePlayerNames();
  const turn = useDarts((state) => state.turn);
  const darts = useDarts((state) => state.darts);
  const bust = useDarts((state) => state.bust);
  const turnOver = useDarts((state) => state.turnOver);
  const winner = useDarts((state) => state.winner);
  const flying = useDarts((state) => state.flying);
  const pendingStart = useDarts((state) => state.pendingStart);
  const throws = useDarts((state) => state.past.length);
  const remaining = useDarts((state) => state.scores[state.turn]);
  const shot = useDarts((state) => state.shot);
  const throwAt = useDarts((state) => state.throwAt);
  const land = useDarts((state) => state.land);
  const advance = useDarts((state) => state.advance);
  const { mySide } = useOnlineSeat(DARTS_SIDES);
  const areaRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const handRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const ready = !pendingStart && !flying && !turnOver && !winner;
  const mine = mySide === null || mySide === turn;
  const tone = turn === "dark" ? "primary" : "secondary";
  const names = { dark: players.dark, light: players.light };
  const last = darts.at(-1);
  const words = { bull: t.darts.bull, miss: t.darts.miss };

  const layout = () =>
    areaRef.current && boardRef.current
      ? measureLayout(
          areaRef.current,
          boardRef.current,
          handRef.current?.offsetHeight || undefined,
        )
      : null;

  const flight = useRef<gsap.core.Timeline | null>(null);

  useEffect(
    () => () => {
      if (!flight.current?.isActive()) return;
      flight.current.kill();
      useDarts.setState({ flying: false });
    },
    [],
  );

  useGSAP(
    () => {
      const hand = handRef.current;
      const current = layout();
      if (!hand || !current || flying) return;
      if (ready) reloadDart(hand, current.hand);
      else stowDart(hand);
    },
    { dependencies: [ready, flying, darts.length, turn], scope: areaRef },
  );

  useEffect(() => {
    const onResize = () => {
      const hand = handRef.current;
      const current = layout();
      if (hand && current && useDarts.getState().flying === false)
        holdDart(hand, current.hand);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const hand = handRef.current;
    const board = boardRef.current;
    const current = layout();
    const aimed = useDarts.getState();
    if (!aimed.flying || !aimed.shot || !hand || !board || !current) return;
    const { point } = aimed.shot;
    gsap.set(reticleRef.current, { opacity: 0 });
    flight.current = flyDart({
      dart: hand,
      board,
      to: toArea(current, shownPoint(point)),
      tilt: tiltFor(point),
      arc: current.height * 0.12,
      onImpact: () => land(),
    });
  }, [shot?.id, land]);

  useEffect(() => {
    if (!turnOver || winner) return;
    const timer = window.setTimeout(() => advance(), bust ? 1600 : 1300);
    return () => window.clearTimeout(timer);
  }, [turnOver, winner, bust, advance]);

  const onFrame = ({ aim, sway, holdMs, holding }: HoldFrame) => {
    const current = layout();
    const reticle = reticleRef.current;
    const hand = handRef.current;
    if (!current || !reticle || !hand) return;
    const target = toArea(current, { x: aim.x + sway.x, y: aim.y + sway.y });
    const spread = holding ? SCATTER + swayAmount(holdMs) : SCATTER;
    const size = spread * current.unit * 2;
    gsap.set(reticle, {
      x: target.x,
      y: target.y,
      xPercent: -50,
      yPercent: -50,
      width: size,
      height: size,
      opacity: 1,
    });
    if (holding) aimDart(hand, current.hand, target, holdMs);
  };

  const onCancel = () => {
    const current = layout();
    gsap.to(reticleRef.current, { opacity: 0, duration: 0.15 });
    if (current && handRef.current)
      gsap.to(handRef.current, { rotation: 0, y: current.hand.y, duration: 0.2 });
  };

  const onRelease = ({ aim, holdMs, speed }: HoldRelease) => {
    throwAt(releasePoint(aim, holdMs, speed));
  };

  const { holding, bind } = useDartHold({
    enabled: ready && mine,
    toBoard: (clientX, clientY) => {
      const current = layout();
      return current ? toBoard(current, clientX, clientY) : null;
    },
    onFrame,
    onRelease,
    onCancel,
  });

  return (
    <div>
      <div
        ref={areaRef}
        role="application"
        tabIndex={0}
        aria-label={t.darts.board}
        aria-disabled={!ready}
        data-testid="oche"
        className={`bg-muted hole-3d focus-visible:ring-accent relative mx-auto aspect-[3/4] w-full max-w-[min(26rem,calc((100dvh_-_14rem)*0.75))] min-w-64 touch-none overflow-hidden rounded-3xl text-[1.6rem] select-none md:max-w-[min(32rem,calc((100dvh_-_14rem)*0.75))] lg:max-w-[min(36rem,calc((100dvh_-_14rem)*0.75))] focus-visible:ring-2 focus-visible:outline-none ${ready ? (holding ? "cursor-grabbing" : "cursor-grab") : ""}`}
        {...bind}
      >
        <div
          ref={boardRef}
          className="@container absolute top-[3%] left-[7%] aspect-square w-[86%]"
        >
          <Dartboard className="size-full drop-shadow-[0_10px_14px_color-mix(in_oklab,var(--shade)_45%,transparent)]" />
          <span
            className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${holding || flying ? "opacity-20" : "opacity-100"}`}
            data-testid="to-go"
          >
            <span
              key={remaining}
              className="font-display animate-pop flex flex-col items-center leading-none"
            >
              <span className="text-primary-foreground text-[26cqw] font-bold [text-shadow:0_0.035em_0_var(--shade),0_0.07em_0.14em_color-mix(in_oklab,var(--shade)_65%,transparent)] [-webkit-text-stroke:0.012em_var(--shade)]">
                {remaining}
              </span>
              <span className="text-primary-foreground mt-[1.5cqw] rounded-full bg-[color-mix(in_oklab,var(--shade)_55%,transparent)] px-[3.5cqw] py-[0.8cqw] text-[5cqw]">
                {t.darts.toGo}
              </span>
            </span>
          </span>
          {darts.map((dart, index) => {
            const spot = boardPercent(dart.point);
            return (
              <span
                key={index}
                className="pointer-events-none absolute"
                style={{ left: `${spot.left}%`, top: `${spot.top}%` }}
              >
                <span
                  className="absolute top-0 left-0 block origin-top"
                  style={{ transform: stuckTransform(dart.point) }}
                >
                  <Dart
                    tone={tone}
                    className={`block ${DART_SIZE} drop-shadow-sm ${index === darts.length - 1 ? "animate-quiver" : ""}`}
                  />
                </span>
              </span>
            );
          })}
          {last ? (
            <span
              key={throws}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
              style={{
                left: `${boardPercent(last.point).left}%`,
                top: `${boardPercent(last.point).top}%`,
              }}
            >
              <span
                className={`font-display animate-cheer block rounded-full px-3 py-1 text-xl whitespace-nowrap shadow-md ${isBigHit(last.hit) ? "bg-accent text-accent-foreground" : "bg-card text-foreground"}`}
                aria-hidden
              >
                {last.hit.points > 0
                  ? `${hitLabel(last.hit, words)} · ${last.hit.points}`
                  : hitLabel(last.hit, words)}
              </span>
            </span>
          ) : null}
        </div>
        {bust ? (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="font-display animate-pop bg-card text-primary rounded-full px-6 py-2 text-5xl shadow-lg">
              {t.darts.bust}
            </span>
          </span>
        ) : null}
        <span className="bg-border pointer-events-none absolute inset-x-[18%] bottom-[3%] h-1 rounded-full" />
        <div
          ref={reticleRef}
          className="border-accent pointer-events-none absolute top-0 left-0 rounded-full border-2 opacity-0 shadow-[0_0_0_2px_var(--color-card)]"
        >
          <span className="bg-accent absolute top-1/2 left-1/2 size-1.5 -translate-1/2 rounded-full" />
        </div>
        <div
          ref={handRef}
          className="pointer-events-none absolute top-0 left-0 opacity-0"
        >
          <Dart tone={tone} className={`block ${DART_SIZE} drop-shadow-lg`} />
        </div>
      </div>
      <DartsTally darts={darts} name={names[turn]} bust={bust} />
    </div>
  );
}
