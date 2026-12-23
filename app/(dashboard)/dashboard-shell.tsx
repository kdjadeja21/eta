"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function DashboardShell({
  fontClassName,
  children,
}: {
  fontClassName: string;
  children: ReactNode;
}) {
  const isDaily = usePathname() === "/daily-view";

  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col",
        isDaily && ["daily-theme bg-background text-foreground", fontClassName],
      )}
    >
      {children}
    </div>
  );
}
