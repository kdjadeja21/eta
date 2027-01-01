import type { ButtonHTMLAttributes, HTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils";
import "./swipe-row-actions.css";

interface SwipeActionsPanelProps extends HTMLAttributes<HTMLDivElement> {
  width: number;
  open: boolean;
  ref?: Ref<HTMLDivElement>;
}

export function SwipeActionsPanel({
  width,
  open,
  className,
  style,
  ref,
  ...props
}: SwipeActionsPanelProps) {
  return (
    <div
      ref={ref}
      className={cn(
        "swipe-actions-panel absolute inset-y-0 right-0 flex opacity-0",
        className,
      )}
      style={{ ...style, width }}
      aria-hidden={!open}
      {...props}
    />
  );
}

type SwipeActionTone = "edit" | "delete";

interface SwipeActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone: SwipeActionTone;
}

function swipeActionToneClass(tone: SwipeActionTone) {
  switch (tone) {
    case "edit":
      return "swipe-action-edit";
    case "delete":
      return "swipe-action-delete";
    default: {
      const exhaustive: never = tone;
      return exhaustive;
    }
  }
}

export function SwipeActionButton({
  tone,
  className,
  type = "button",
  ...props
}: SwipeActionButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "swipe-action-btn flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-none text-[12px] font-bold",
        swipeActionToneClass(tone),
        className,
      )}
      {...props}
    />
  );
}

const reducedMotionQuery =
  typeof window === "undefined"
    ? null
    : window.matchMedia("(prefers-reduced-motion: reduce)");

function prefersReducedMotion() {
  return reducedMotionQuery?.matches === true;
}

export function syncSwipeRowLift(
  slide: HTMLElement,
  offset: number,
  actionsWidth: number,
  animate: boolean,
) {
  const row = slide.parentElement;
  if (!row) return;

  const progress = Math.min(1, Math.max(0, -offset / actionsWidth));
  const reduceMotion = prefersReducedMotion();
  const lift = reduceMotion && animate ? (progress >= 0.5 ? 1 : 0) : progress;

  row.dataset.swipeAnimate = animate && !reduceMotion ? "true" : "false";
  row.style.setProperty("--swipe-lift", String(lift));
  row.style.zIndex = lift > 0 ? "1" : "";
}
