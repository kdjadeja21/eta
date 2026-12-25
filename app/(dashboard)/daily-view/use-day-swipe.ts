import {
  useCallback,
  useLayoutEffect,
  useRef,
  type PointerEvent,
} from "react";
import { flushSync } from "react-dom";

const LOCK_PX = 8;
const SWIPE_PX = 50;
const SLIDE_PX = 96;
const FLICK_PX = 18;
const FLICK_VX = 0.45;
const EXIT_PAD_PX = 48;
const RUBBER_LIMIT_PX = 80;
const DRAG_FADE = 0.12;
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXIT_EASING = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const EXIT_MS = 140;
const ENTER_MS = 220;
const BOUNCE_MS = 280;
const MIN_EXIT_MS = 90;
const MAX_EXIT_MS = 220;
const VELOCITY_STALE_MS = 80;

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

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function frame(offset: number, opacity: number): Keyframe {
  return { transform: `translate3d(${offset}px, 0, 0)`, opacity };
}

function viewportWidth() {
  return Math.max(window.innerWidth, 1);
}

function slideDistance() {
  return Math.min(Math.max(SLIDE_PX, viewportWidth() * 0.28), 168);
}

function dragOpacity(offset: number) {
  return 1 - Math.min(Math.abs(offset) / viewportWidth(), 1) * DRAG_FADE;
}

/** Diminishing resistance that approaches a clean cap as the drag grows. */
function rubberBand(dx: number) {
  const limit = Math.min(RUBBER_LIMIT_PX, viewportWidth() * 0.22);
  const sign = Math.sign(dx) || 1;
  const distance = Math.abs(dx);
  return sign * limit * (1 - 1 / (distance / limit + 1));
}

function exitTarget(from: number, step: DayStep) {
  return -step * Math.max(Math.abs(from) + EXIT_PAD_PX, slideDistance());
}

function enterOffset(step: DayStep) {
  return step * Math.max(56, Math.round(slideDistance() * 0.62));
}

function exitDuration(from: number, to: number, velocity: number) {
  const distance = Math.abs(to - from);
  const aligned =
    velocity === 0 || Math.sign(velocity) === Math.sign(to - from);
  const speed = Math.max(aligned ? Math.abs(velocity) : 0, distance / EXIT_MS);
  return Math.min(MAX_EXIT_MS, Math.max(MIN_EXIT_MS, distance / speed));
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

  useLayoutEffect(() => {
    optionsRef.current = options;
  });

  const parts = () =>
    Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>("[data-day-motion]") ?? [],
    );

  /** Applies a day change that is still waiting for its exit animation. */
  const flush = useCallback(() => pendingRef.current?.(), []);

  const setCompositing = (active: boolean) => {
    for (const el of parts()) {
      el.style.willChange = active ? "transform, opacity" : "";
    }
  };

  const place = (offset: number) => {
    offsetRef.current = offset;
    for (const el of parts()) {
      el.style.transform = offset ? `translate3d(${offset}px, 0, 0)` : "";
      el.style.opacity = offset ? String(dragOpacity(offset)) : "";
      if (offset) el.style.willChange = "transform, opacity";
    }
  };

  const animate = (keyframes: Keyframe[], timing: KeyframeAnimationOptions) =>
    parts().map((el) => {
      el.getAnimations().forEach((animation) => animation.cancel());
      el.style.willChange = "transform, opacity";
      return el.animate(keyframes, timing);
    });

  const settle = (animations: Animation[]) => {
    const done = () => setCompositing(false);
    if (animations[0]) animations[0].onfinish = done;
    else done();
  };

  const springBack = () => {
    const offset = offsetRef.current;
    if (!offset) {
      setCompositing(false);
      return;
    }
    place(0);
    settle(
      animate([frame(offset, dragOpacity(offset)), frame(0, 1)], {
        duration: BOUNCE_MS,
        easing: EASING,
      }),
    );
  };

  const slideTo = (step: DayStep, velocity = 0) => {
    flush();
    const { canGoNext, onPrev, onNext } = optionsRef.current;
    if (step === 1 && !canGoNext) {
      springBack();
      return;
    }
    const change = step === 1 ? onNext : onPrev;
    if (prefersReducedMotion()) {
      place(0);
      setCompositing(false);
      change();
      return;
    }

    const from = offsetRef.current;
    const to = exitTarget(from, step);
    const exit = animate(
      [frame(from, dragOpacity(from)), frame(to, 0)],
      {
        duration: exitDuration(from, to, velocity),
        easing: EXIT_EASING,
        fill: "forwards",
      },
    );
    const commit = () => {
      if (pendingRef.current !== commit) return;
      pendingRef.current = null;
      flushSync(change);
      place(0);
      exit.forEach((animation) => animation.cancel());
      settle(
        animate([frame(enterOffset(step), 0), frame(0, 1)], {
          duration: ENTER_MS,
          easing: EASING,
        }),
      );
    };
    pendingRef.current = commit;
    if (exit[0]) exit[0].onfinish = commit;
    else commit();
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
      for (const el of parts()) {
        el.getAnimations().forEach((animation) => animation.cancel());
      }
      setCompositing(true);
    }
    sampleVelocity(drag, event.clientX, event.timeStamp);
    if (prefersReducedMotion()) return;
    const blocked = dx < 0 && !optionsRef.current.canGoNext;
    place(blocked ? rubberBand(dx) : dx);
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
