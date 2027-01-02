"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { flushSync } from "react-dom";
import {
  markSwipeActionsHintSeen,
  useSwipeActionsHint,
} from "@/hooks/use-swipe-actions-hint";

const LOCK_PX = 7;
const LOCK_RATIO = 1.2;
const OPEN_AT = 0.36;
const STAY_OPEN_AT = 0.68;
const FLICK_SPEED = 0.46;
const FLICK_PX = 17;
const STALE_SPEED_MS = 85;
const STRETCH_PX = 14;
const STIFFNESS = 530;
const DAMPING = 37;
const CLICK_SUPPRESS_MS = 500;

interface Drag {
  id: number;
  x: number;
  y: number;
  touch: boolean;
  wasOpen: boolean;
  active: boolean;
  start: number;
  width: number;
  lastX: number;
  lastTime: number;
  speed: number;
  ticked: boolean;
}

interface SwipeRowOptions {
  disabled: boolean;
  hint: boolean;
}

let closeActiveRow: (() => void) | null = null;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const readTravel = (row: HTMLElement) =>
  Number(row.style.getPropertyValue("--swipe-travel")) || 0;

const writeTravel = (row: HTMLElement, value: number) =>
  row.style.setProperty("--swipe-travel", Math.max(0, value).toFixed(5));

/** Width of the actions at rest. The tray grows with an overdragged row. */
function actionsWidth(row: HTMLElement) {
  const tray = row.querySelector<HTMLElement>("[data-swipe-actions]");
  return (tray?.offsetWidth ?? 0) / Math.max(1, readTravel(row));
}

/** Keeps the row's icon on screen only if the title and amount still fit. */
function fitArt(row: HTMLElement) {
  if (readTravel(row) > 0.001) return;
  const art = row.querySelector<HTMLElement>("[data-swipe-art]");
  const title = row.querySelector<HTMLElement>("[data-swipe-title]");
  const price = row.querySelector<HTMLElement>("[data-swipe-price]");
  const tray = row.querySelector<HTMLElement>("[data-swipe-actions]");
  if (!art || !title || !price || !tray) return;

  const rowRect = row.getBoundingClientRect();
  const artRect = art.getBoundingClientRect();
  const titleRect = title.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(title);
  const textWidth = range.getBoundingClientRect().width;
  const trayWidth = tray.getBoundingClientRect().width;
  const right = price.getBoundingClientRect().left - 21;
  const usable = right - rowRect.left - trayWidth - textWidth - 2;
  const size = Math.min(35, Math.floor(usable - 19), artRect.width * 0.9);
  const keep = size >= 28;

  row.toggleAttribute("data-swipe-keep-art", keep);
  if (!keep) return;
  row.style.setProperty("--swipe-art-scale", String(size / artRect.width));
  row.style.setProperty(
    "--swipe-art-shift",
    `${trayWidth + 11 - (artRect.left - rowRect.left)}px`,
  );
  row.style.setProperty(
    "--swipe-label-shift",
    `${trayWidth + 19 + size - (titleRect.left - rowRect.left)}px`,
  );
}

export function useSwipeRow({ disabled, hint }: SwipeRowOptions) {
  const rowRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const frameRef = useRef<number | null>(null);
  const openRef = useRef(false);
  const draggedAtRef = useRef(0);
  const [isOpen, setIsOpen] = useState(false);

  const stopSpring = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);

  const settle = useCallback(
    (open: boolean, velocity = 0) => {
      const row = rowRef.current;
      if (!row) return;
      stopSpring();
      if (open) fitArt(row);

      const target = open ? 1 : 0;
      let x = readTravel(row);
      let v = Math.min(5, Math.max(-5, velocity));
      let last = performance.now();
      const end = () => {
        writeTravel(row, target);
        frameRef.current = null;
      };
      if (
        prefersReducedMotion() ||
        (Math.abs(target - x) < 0.001 && Math.abs(v) < 0.01)
      ) {
        end();
        return;
      }

      const frame = (now: number) => {
        if (now - last > 150) return end();
        let dt = Math.max(0, (now - last) / 1000);
        last = now;
        while (dt > 0) {
          const step = Math.min(0.005, dt);
          v += ((target - x) * STIFFNESS - v * DAMPING) * step;
          x += v * step;
          dt -= step;
        }
        if (
          (x <= 0 && target === 0) ||
          (Math.abs(x - target) < 0.0015 && Math.abs(v) < 0.06)
        ) {
          return end();
        }
        writeTravel(row, x);
        frameRef.current = requestAnimationFrame(frame);
      };
      frameRef.current = requestAnimationFrame(frame);
    },
    [stopSpring],
  );

  const reveal = useCallback(
    function reveal(open: boolean, velocity = 0) {
      const row = rowRef.current;
      if (!row) return;
      const close = () => reveal(false);

      if (open) {
        if (!openRef.current) closeActiveRow?.();
        closeActiveRow = close;
      } else if (openRef.current) {
        closeActiveRow = null;
        const tray = row.querySelector("[data-swipe-actions]");
        if (tray?.contains(document.activeElement)) {
          row
            .querySelector<HTMLElement>("[data-swipe-trigger]")
            ?.focus({ preventScroll: true });
        }
      }

      openRef.current = open;
      setIsOpen(open);
      settle(open, velocity);
    },
    [settle],
  );

  const cancelPeek = useSwipeActionsHint(hint && !disabled, settle, rowRef);

  useEffect(
    () => () => {
      stopSpring();
      if (openRef.current) closeActiveRow = null;
    },
    [stopSpring],
  );

  useEffect(() => {
    if (disabled && openRef.current) reveal(false);
  }, [disabled, reveal]);

  useEffect(() => {
    if (!isOpen) return;
    const closeIfOutside = (event: Event) => {
      if (!rowRef.current?.contains(event.target as Node)) reveal(false);
    };
    const dismiss = () => {
      if (!dragRef.current?.active) reveal(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") reveal(false);
    };

    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("scroll", dismiss, { passive: true });
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("focusin", closeIfOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("resize", dismiss);
    };
  }, [isOpen, reveal]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    draggedAtRef.current = 0;
    cancelPeek();
    if (disabled || !event.isPrimary || event.button !== 0) return;
    if ((event.target as Element).closest("input")) return;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      touch: event.pointerType === "touch",
      wasOpen: openRef.current,
      active: false,
      start: 0,
      width: actionsWidth(event.currentTarget),
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
      ticked: false,
    };
  };

  const tick = (drag: Drag) => {
    if (drag.ticked || !drag.touch || prefersReducedMotion()) return;
    drag.ticked = true;
    navigator.vibrate?.(9);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const row = rowRef.current;
    if (!row || drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;

    if (!drag.active) {
      // A mouse released outside the row never delivers its pointerup here.
      if (event.buttons === 0) {
        dragRef.current = null;
        return;
      }
      if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_PX) return;
      if (Math.abs(dx) < LOCK_RATIO * Math.abs(dy)) {
        dragRef.current = null;
        closeActiveRow?.();
        return;
      }
      drag.active = true;
      stopSpring();
      fitArt(row);
      drag.start = readTravel(row) * drag.width;
      if (dx < 0) markSwipeActionsHintSeen();
      if (!openRef.current) closeActiveRow?.();
      row.setPointerCapture(event.pointerId);
      row.setAttribute("data-swipe-dragging", "");
    }

    const dt = event.timeStamp - drag.lastTime;
    if (dt >= 5) {
      drag.speed = (drag.lastX - event.clientX) / dt;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
    }

    const travel = drag.start - dx;
    const extra = Math.max(0, travel - drag.width);
    const stretch = prefersReducedMotion()
      ? 0
      : STRETCH_PX * (1 - Math.exp(-extra / 55));
    writeTravel(row, (Math.min(drag.width, travel) + stretch) / drag.width);

    const crossed = drag.wasOpen
      ? travel <= drag.width * STAY_OPEN_AT
      : travel >= drag.width * OPEN_AT;
    if (crossed) tick(drag);
  };

  const release = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag?.id !== event.pointerId) return;
    // Children losing their implicit touch capture to the row is not a release.
    if (
      event.type === "lostpointercapture" &&
      event.target !== event.currentTarget
    ) {
      return;
    }
    dragRef.current = null;
    if (!drag.active) return;
    event.currentTarget.removeAttribute("data-swipe-dragging");

    let open = drag.wasOpen;
    let velocity = 0;
    if (event.type === "pointerup") {
      draggedAtRef.current = performance.now();
      const travel = drag.x - event.clientX;
      const speed =
        event.timeStamp - drag.lastTime < STALE_SPEED_MS ? drag.speed : 0;
      const flicked =
        Math.abs(speed) > FLICK_SPEED && Math.abs(travel) > FLICK_PX;
      const fraction = (drag.start + travel) / drag.width;
      open = flicked
        ? speed > 0
        : fraction >= (drag.wasOpen ? STAY_OPEN_AT : OPEN_AT);
      if (open !== drag.wasOpen) tick(drag);
      velocity = (speed * 1000) / drag.width;
    }
    reveal(open, velocity);
  };

  /** Swallows the click that ends a drag, and taps that only close the row. */
  const onClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    const fromDrag =
      event.detail > 0 &&
      draggedAtRef.current > 0 &&
      performance.now() - draggedAtRef.current < CLICK_SUPPRESS_MS;
    const closing =
      openRef.current &&
      !(event.target as Element).closest("[data-swipe-actions]");
    if (!fromDrag && !closing) return;
    draggedAtRef.current = 0;
    event.preventDefault();
    event.stopPropagation();
    if (!fromDrag) reveal(false);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const row = event.currentTarget;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      markSwipeActionsHintSeen();
      flushSync(() => reveal(true));
      row
        .querySelector<HTMLElement>("[data-swipe-actions] button")
        ?.focus({ preventScroll: true });
    } else if (event.key === "ArrowRight" && openRef.current) {
      event.preventDefault();
      reveal(false);
    }
  };

  const close = useCallback(() => reveal(false), [reveal]);

  return {
    rowRef,
    isOpen,
    close,
    rowHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onClickCapture,
      onKeyDown,
    },
  };
}
