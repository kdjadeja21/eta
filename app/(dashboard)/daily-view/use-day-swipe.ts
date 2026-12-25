import {
  useCallback,
  useLayoutEffect,
  useRef,
  type PointerEvent,
} from "react";
import { flushSync } from "react-dom";

const LOCK_PX = 8;
const SWIPE_PX = 50;
const FLICK_PX = 18;
const FLICK_VX = 0.45;
const RUBBER_LIMIT_PX = 38;
const DRAG_NORM_PX = 130;
const BLOCKED_NORM_PX = 40;
const EXIT_MS = 135;
const EXIT_OPACITY_MS = 120;
const SETTLE_MS = 320;
const SETTLE_OPACITY_MS = 200;
const BOUNCE_MS = 280;
const VELOCITY_STALE_MS = 80;
const BOUNCE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXIT_EASING = "cubic-bezier(0.4, 0, 1, 1)";
const SETTLE_EASING = "cubic-bezier(0.18, 1.24, 0.32, 1)";
const REST_TRANSFORM =
  "translate3d(0, 0, 0) scaleX(1) scaleY(1) skewX(0deg)";
const EXIT_TRANSITION = `transform ${EXIT_MS}ms ${EXIT_EASING}, letter-spacing ${EXIT_MS}ms ease-in, opacity ${EXIT_OPACITY_MS}ms ease-in`;
const SETTLE_TRANSITION = `transform ${SETTLE_MS}ms ${SETTLE_EASING}, letter-spacing ${SETTLE_MS}ms ease-out, opacity ${SETTLE_OPACITY_MS}ms ease-out`;
const BOUNCE_TRANSITION = `transform ${BOUNCE_MS}ms ${BOUNCE_EASING}, letter-spacing ${BOUNCE_MS}ms ${BOUNCE_EASING}, opacity ${BOUNCE_MS}ms ${BOUNCE_EASING}`;

/** -1 is the previous day, 1 is the next one. */
type DayStep = -1 | 1;

interface DaySwipeOptions {
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

interface Drag {
  id: number;
  x: number;
  y: number;
  locked: boolean;
  lastX: number;
  lastT: number;
  vx: number;
}

interface DayMotion {
  origin: string;
  transform: string;
  tracking: string;
  opacity: string;
  transition: string;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function dragSign(dragX: number) {
  return dragX >= 0 ? 1 : -1;
}

function originFor(sign: number) {
  return sign > 0 ? "0% 50%" : "100% 50%";
}

/** Diminishing resistance that approaches a clean cap as the drag grows. */
function rubberBand(dx: number) {
  const sign = Math.sign(dx) || 1;
  const distance = Math.abs(dx);
  return (
    sign * RUBBER_LIMIT_PX * (1 - 1 / (distance / RUBBER_LIMIT_PX + 1))
  );
}

function dragMotion(dragX: number, blocked: boolean): DayMotion {
  const sign = dragSign(dragX);
  if (blocked) {
    const bNorm = clamp(Math.abs(dragX) / BLOCKED_NORM_PX, 0, 1);
    return {
      origin: originFor(sign),
      transform: `translate3d(${dragX * 0.16}px, 0, 0) scaleX(${1 + bNorm * 0.04}) skewX(${-sign * bNorm * 3.5}deg)`,
      tracking: `${bNorm * 0.05}em`,
      opacity: "1",
      transition: "none",
    };
  }
  const norm = clamp(Math.abs(dragX) / DRAG_NORM_PX, 0, 1);
  return {
    origin: originFor(sign),
    transform: `translate3d(${dragX * 0.4}px, 0, 0) scaleX(${1 + norm * 0.07}) scaleY(${1 - norm * 0.025}) skewX(${-sign * norm * 7.5}deg)`,
    tracking: `${norm * 0.11}em`,
    opacity: `${1 - norm * 0.09}`,
    transition: "none",
  };
}

function exitMotion(step: DayStep): DayMotion {
  const exitSign = step === 1 ? -1 : 1;
  return {
    origin: originFor(exitSign),
    transform: `translate3d(${exitSign * 68}px, 0, 0) scaleX(1.1) scaleY(0.95) skewX(${-exitSign * 9}deg)`,
    tracking: "0.15em",
    opacity: "0",
    transition: EXIT_TRANSITION,
  };
}

function enterMotion(step: DayStep): DayMotion {
  const enterFrom = step === 1 ? 1 : -1;
  return {
    origin: enterFrom > 0 ? "100% 50%" : "0% 50%",
    transform: `translate3d(${enterFrom * 44}px, 0, 0) scaleX(1.08) scaleY(0.96) skewX(${enterFrom * 6}deg)`,
    tracking: "0.11em",
    opacity: "0",
    transition: "none",
  };
}

function restMotion(transition: string): DayMotion {
  return {
    origin: "50% 50%",
    transform: REST_TRANSFORM,
    tracking: "0em",
    opacity: "1",
    transition,
  };
}

function sampleVelocity(drag: Drag, x: number, time: number) {
  const dt = time - drag.lastT;
  if (dt > 0) drag.vx = (x - drag.lastX) / dt;
  drag.lastX = x;
  drag.lastT = time;
}

function releaseVelocity(drag: Drag, x: number, time: number) {
  const dt = time - drag.lastT;
  if (dt > VELOCITY_STALE_MS) return 0;
  if (dt > 0) return (x - drag.lastX) / dt;
  return drag.vx;
}

/** Moves every `[data-day-motion]` element under `rootRef` as the day changes. */
export function useDaySwipe(options: DaySwipeOptions) {
  const rootRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef(options);
  const dragRef = useRef<Drag | null>(null);
  const offsetRef = useRef(0);
  const pendingRef = useRef<(() => void) | null>(null);
  const motionGenRef = useRef(0);
  const finishTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    optionsRef.current = options;
  });

  const parts = () =>
    Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>("[data-day-motion]") ?? [],
    );

  const bumpMotion = () => {
    motionGenRef.current += 1;
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    return motionGenRef.current;
  };

  /** Applies a day change that is still waiting for its exit animation. */
  const flush = useCallback(() => pendingRef.current?.(), []);

  const writeMotion = (el: HTMLElement, motion: DayMotion, active: boolean) => {
    el.dataset.dayStretching = "true";
    el.style.transformOrigin = motion.origin;
    el.style.transform = motion.transform;
    el.style.letterSpacing = motion.tracking;
    el.style.opacity = motion.opacity;
    el.style.transition = motion.transition;
    el.style.willChange = active
      ? "transform, letter-spacing, opacity"
      : "auto";
  };

  const clearMotion = (el: HTMLElement) => {
    delete el.dataset.dayStretching;
    el.style.transformOrigin = "";
    el.style.transform = "";
    el.style.letterSpacing = "";
    el.style.opacity = "";
    el.style.transition = "";
    el.style.willChange = "auto";
  };

  const applyMotion = (motion: DayMotion, active = true) => {
    for (const el of parts()) {
      el.getAnimations().forEach((animation) => animation.cancel());
      writeMotion(el, motion, active);
    }
  };

  const resetMotion = () => {
    offsetRef.current = 0;
    for (const el of parts()) {
      el.getAnimations().forEach((animation) => animation.cancel());
      clearMotion(el);
    }
  };

  const afterTransition = (ms: number, gen: number, done: () => void) => {
    const el = parts()[0];
    const onEnd = (event: TransitionEvent) => {
      if (!el || event.target !== el || event.propertyName !== "transform") {
        return;
      }
      finish();
    };
    const finish = () => {
      el?.removeEventListener("transitionend", onEnd);
      if (motionGenRef.current !== gen) return;
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
      done();
    };
    finishTimerRef.current = window.setTimeout(finish, ms + 40);
    if (!el) {
      finish();
      return;
    }
    el.addEventListener("transitionend", onEnd);
  };

  const springBack = () => {
    const offset = offsetRef.current;
    if (!offset) {
      resetMotion();
      return;
    }
    const gen = bumpMotion();
    applyMotion(restMotion(BOUNCE_TRANSITION));
    offsetRef.current = 0;
    afterTransition(BOUNCE_MS, gen, resetMotion);
  };

  const slideTo = (step: DayStep, _velocity = 0) => {
    flush();
    const { canGoNext, onPrev, onNext } = optionsRef.current;
    if (step === 1 && !canGoNext) {
      springBack();
      return;
    }
    const change = step === 1 ? onNext : onPrev;
    if (prefersReducedMotion()) {
      bumpMotion();
      resetMotion();
      change();
      return;
    }

    const gen = bumpMotion();
    applyMotion(exitMotion(step));
    const commit = () => {
      if (pendingRef.current !== commit) return;
      pendingRef.current = null;
      flushSync(change);
      applyMotion(enterMotion(step));
      for (const el of parts()) void el.offsetWidth;
      const settleGen = bumpMotion();
      applyMotion(restMotion(SETTLE_TRANSITION));
      offsetRef.current = 0;
      afterTransition(SETTLE_MS, settleGen, resetMotion);
    };
    pendingRef.current = commit;
    afterTransition(EXIT_MS, gen, commit);
  };

  const cancelDrag = () => {
    dragRef.current = null;
    springBack();
  };

  const onPointerDown = (event: PointerEvent) => {
    // A second finger means a pinch, not a swipe.
    if (!event.isPrimary) {
      cancelDrag();
      return;
    }
    dragRef.current = null;
    if (event.pointerType === "mouse") return;
    if ((event.target as Element).closest('[aria-label="Spending insights"]')) {
      return;
    }
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      locked: false,
      lastX: event.clientX,
      lastT: event.timeStamp,
      vx: 0,
    };
  };

  const onPointerMove = (event: PointerEvent) => {
    const drag = dragRef.current;
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.locked) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_PX) return;
      if (Math.abs(dx) <= Math.abs(dy)) {
        dragRef.current = null;
        return;
      }
      drag.locked = true;
      drag.lastX = event.clientX;
      drag.lastT = event.timeStamp;
      drag.vx = 0;
      event.currentTarget.setPointerCapture(event.pointerId);
      flush();
      bumpMotion();
      for (const el of parts()) {
        el.getAnimations().forEach((animation) => animation.cancel());
      }
    }
    sampleVelocity(drag, event.clientX, event.timeStamp);
    if (prefersReducedMotion()) return;
    const blocked = dx < 0 && !optionsRef.current.canGoNext;
    const dragX = blocked ? rubberBand(dx) : dx;
    offsetRef.current = dragX;
    applyMotion(dragMotion(dragX, blocked));
  };

  const onPointerUp = (event: PointerEvent) => {
    const drag = dragRef.current;
    if (drag?.id !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.locked) return;
    const dx = event.clientX - drag.x;
    const vx = releaseVelocity(drag, event.clientX, event.timeStamp);
    const flicked =
      Math.abs(vx) >= FLICK_VX &&
      Math.abs(dx) >= FLICK_PX &&
      Math.sign(vx) === Math.sign(dx);
    if (Math.abs(dx) > SWIPE_PX || flicked) slideTo(dx > 0 ? -1 : 1, vx);
    else springBack();
  };

  return {
    rootRef,
    slideTo,
    flush,
    swipeHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: cancelDrag,
    },
  };
}

export type DaySwipeHandlers = ReturnType<typeof useDaySwipe>["swipeHandlers"];
