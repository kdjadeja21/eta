import type { ButtonHTMLAttributes, HTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils";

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
      className={cn("absolute inset-y-0 right-0 flex opacity-0", className)}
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
      return "bg-accent text-accent-foreground";
    case "delete":
      return "bg-destructive/10 text-destructive";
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
        "flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-none text-[12px] font-bold",
        swipeActionToneClass(tone),
        className,
      )}
      {...props}
    />
  );
}
