import type { ReactNode } from "react";
import { DayPreview } from "@/components/sky/day-preview";

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="daily-shell flex min-h-dvh flex-col">
      {children}
      <DayPreview />
    </div>
  );
}
