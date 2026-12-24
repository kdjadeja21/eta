"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DayPreview } from "@/components/sky/day-preview";
import { cn } from "@/lib/utils";
import { isSkyRoute } from "./sky-routes";

export function DashboardShell({
  fontClassName,
  children,
}: {
  fontClassName: string;
  children: ReactNode;
}) {
  const isSky = isSkyRoute(usePathname());

  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col",
        isSky && ["daily-theme bg-background text-foreground", fontClassName],
      )}
    >
      {children}
      {isSky && <DayPreview />}
    </div>
  );
}
