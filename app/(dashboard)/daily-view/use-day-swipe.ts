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
const RESISTANCE = 0.25;
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXIT_MS = 140;
const ENTER_MS = 260;
const BOUNCE_MS = 320;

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
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function frame(offset: number, opacity: number): Keyframe {
  return { transform: `translate3d(${offset}px, 0, 0)`, opacity };
}

function dragOpacity(offset: number) {
  return 1 - Math.min(Math.abs(offset) / window.innerWidth, 1) * 0.6;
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

  const place = (offset: number) => {
    offsetRef.current = offset;
    for (const el of parts()) {
      el.style.transform = offset ? `translate3d(${offset}px, 0, 0)` : "";
      el.style.opacity = offset ? String(dragOpacity(offset)) : "";
    }
  };

  const animate = (keyframes: Keyframe[], timing: KeyframeAnimationOptions) =>
    parts().map((el) => {
      el.getAnimations().forEach((animation) => animation.cancel());
      return el.animate(keyframes, timing);
    });

  const springBack = () => {
    const offset = offsetRef.current;
    if (!offset) return;
    place(0);
    animate([frame(offset, dragOpacity(offset)), frame(0, 1)], {
      duration: BOUNCE_MS,
      easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    });
  };

  const slideTo = (step: DayStep) => {
    flush();
    const { canGoNext, onPrev, onNext } = optionsRef.current;
    if (step === 1 && !canGoNext) {
      springBack();
      return;
    }
    const change = step === 1 ? onNext : onPrev;
    if (prefersReducedMotion()) {
      place(0);
      change();
      return;
    }

    const from = offsetRef.current;
    const exit = animate(
      [frame(from, dragOpacity(from)), frame(-step * SLIDE_PX, 0)],
      { duration: EXIT_MS, easing: "ease-in", fill: "forwards" },
    );
    const commit = () => {
      if (pendingRef.current !== commit) return;
      pendingRef.current = null;
      flushSync(change);
      place(0);
      exit.forEach((animation) => animation.cancel());
      animate([frame(step * SLIDE_PX, 0), frame(0, 1)], {
        duration: ENTER_MS,
        easing: EASING,
      });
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
      event.currentTarget.setPointerCapture(event.pointerId);
      flush();
      for (const el of parts()) {
        el.getAnimations().forEach((animation) => animation.cancel());
      }
    }
    if (prefersReducedMotion()) return;
    const blocked = dx < 0 && !optionsRef.current.canGoNext;
    place(blocked ? dx * RESISTANCE : dx);
  };

  const onPointerUp = (event: PointerEvent) => {
    const drag = dragRef.current;
    if (drag?.id !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.locked) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) > SWIPE_PX) slideTo(dx > 0 ? -1 : 1);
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
