"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

const ROTATE_MS = 5000;
const SWIPE_PX = 24;

export interface InsightSlide {
  label: string;
  content: ReactNode;
}

/** Stacks the slides in one cell so the banner keeps its height while rotating. */
export function DailyInsights({ slides }: { slides: InsightSlide[] }) {
  const [index, setIndex] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const swipedRef = useRef(false);
  const count = slides.length;
  const active = index < count ? index : 0;

  useEffect(() => {
    if (count < 2) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (
        document.hidden ||
        reduceMotion.matches ||
        dragRef.current ||
        boxRef.current?.matches(":focus-within")
      ) {
        return;
      }
      setIndex((current) => (current + 1) % count);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
    // `active` restarts the countdown after a manual change.
  }, [count, active]);

  const next = () => (active + 1) % count;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setIndex(next());
    dotRefs.current[next()]?.focus();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return;
    swipedRef.current = false;
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    (event.target as Element).setPointerCapture(event.pointerId);
  };

  const onPointerUp = (event: PointerEvent) => {
    const start = dragRef.current;
    if (start?.id !== event.pointerId) return;
    dragRef.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) <= SWIPE_PX || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
    swipedRef.current = true;
    setIndex(next());
    if (boxRef.current?.contains(document.activeElement)) {
      (document.activeElement as HTMLElement).blur();
    }
  };

  const rotates = count > 1;

  return (
    <div
      ref={boxRef}
      role="group"
      aria-label="Spending insights"
      className={cn(
        "relative grid w-fit max-w-full text-sm leading-snug md:text-base",
        rotates && "cursor-grab touch-pan-y select-none",
      )}
      onKeyDown={rotates ? onKeyDown : undefined}
      onPointerDown={rotates ? onPointerDown : undefined}
      onPointerUp={rotates ? onPointerUp : undefined}
      onPointerCancel={() => (dragRef.current = null)}
    >
      {slides.map((slide, i) => (
        <p
          key={slide.label}
          aria-hidden={i !== active}
          className={cn(
            "pointer-events-none col-start-1 row-start-1 flex items-start gap-1.5 transition-opacity duration-500",
            i !== active && "opacity-0",
          )}
        >
          {slide.content}
        </p>
      ))}
      {rotates && (
        <div className="absolute top-full -left-2 flex">
          {slides.map((slide, i) => (
            <button
              key={slide.label}
              ref={(node) => {
                dotRefs.current[i] = node;
              }}
              type="button"
              aria-label={slide.label}
              aria-pressed={i === active}
              onClick={(event) => {
                // A swipe that starts on a dot also fires a click.
                if (event.detail && swipedRef.current) return;
                setIndex(i);
                if (event.detail) event.currentTarget.blur();
              }}
              className="group flex size-6 touch-pan-y items-center justify-center"
            >
              <span className="size-1.5 rounded-full bg-current opacity-35 transition-opacity group-aria-pressed:bg-primary group-aria-pressed:opacity-100" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
