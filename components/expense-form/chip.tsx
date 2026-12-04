import * as React from "react";
import { cn } from "@/lib/utils";

interface ChipProps extends React.ComponentProps<"button"> {
  selected?: boolean;
}

export function Chip({ selected, className, type = "button", ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors active:scale-[0.98]",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background text-foreground hover:bg-accent/50",
        className
      )}
      {...props}
    />
  );
}
