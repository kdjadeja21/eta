"use client";

import type { ReactNode } from "react";
import { useInView } from "@/hooks/use-in-view";
import { cn } from "@/lib/utils";

interface ReportSectionProps {
  title: string;
  description?: string;
  action?: ReactNode;
  /** A function child receives whether the section has scrolled into view. */
  children: ReactNode | ((inView: boolean) => ReactNode);
}

export function ReportSection({
  title,
  description,
  action,
  children,
}: ReportSectionProps) {
  const [ref, inView] = useInView<HTMLElement>();

  return (
    <section
      ref={ref}
      className={cn("min-w-0 py-6 md:py-8", inView ? "reveal-up" : "opacity-0")}
    >
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
        <h2 className="daily-display text-2xl md:text-3xl">{title}</h2>
        {action}
      </div>
      {description && (
        <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
      )}
      <div className="mt-4">
        {typeof children === "function" ? children(inView) : children}
      </div>
    </section>
  );
}

/** Two sections side by side from tablet up, split by a divider. */
export function ReportColumns({ children }: { children: ReactNode }) {
  return (
    <div className="grid border-b max-md:divide-y md:grid-cols-2 md:*:first:pr-6 md:*:last:border-l md:*:last:pl-6 lg:*:first:pr-12 lg:*:last:pl-12">
      {children}
    </div>
  );
}

export function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; content?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-muted p-[3px]">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-label={option.label}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex h-[30px] min-w-9 cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-bold text-muted-foreground",
            value === option.value && "bg-background text-primary shadow-sm",
          )}
        >
          {option.content ?? option.label}
        </button>
      ))}
    </div>
  );
}
