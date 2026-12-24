"use client";

import { useState } from "react";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { DayCell } from "@/lib/report-insights";
import { cn } from "@/lib/utils";
import { ReportSection } from "./report-section";

interface SpendingCalendarProps {
  cells: DayCell[];
}

const DAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LEGEND_LEVELS = [0, 0.15, 0.35, 0.55, 0.75, 1];

function heatColor(level: number): string {
  if (level === 0) return "var(--muted)";
  const strength = Math.min(90, 15 + Math.floor(level * 5) * 18);
  return `color-mix(in srgb, var(--chart-teal) ${strength}%, transparent)`;
}

export function SpendingCalendar({ cells }: SpendingCalendarProps) {
  const [hovered, setHovered] = useState<DayCell | null>(null);
  const formatCurrency = useFormattedCurrency();

  const activeCells = cells.filter((c) => !c.isPadding);
  const maxAmount = Math.max(...activeCells.map((c) => c.amount), 0);
  const peakCell = activeCells.reduce(
    (a, b) => (b.amount > a.amount ? b : a),
    activeCells[0] ?? { amount: 0 },
  );
  const level = (amount: number) => (maxAmount === 0 ? 0 : amount / maxAmount);

  return (
    <ReportSection
      title="Calendar"
      description="Darker days had more spending. Hover or tap a day for details."
    >
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted-foreground">
        {DAY_HEADERS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, index) => {
          if (cell.isPadding) {
            return <div key={`pad-${index}`} className="aspect-square" />;
          }

          const isPeak = cell.date === peakCell?.date && cell.amount > 0;

          return (
            <button
              key={cell.date}
              type="button"
              onPointerEnter={() => setHovered(cell)}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setHovered(null);
              }}
              onFocus={() => setHovered(cell)}
              onClick={() => setHovered(cell)}
              aria-label={`${cell.date}: ${formatCurrency(cell.amount)}`}
              className={cn(
                "flex aspect-square cursor-default items-center justify-center rounded-lg text-[11px] font-bold transition-transform",
                level(cell.amount) > 0.55 ? "text-background" : "text-foreground",
                isPeak && "ring-2 ring-primary ring-offset-1 ring-offset-background",
                hovered?.date === cell.date && "scale-110",
                cell.isToday && !isPeak && "ring-1 ring-muted-foreground/40",
              )}
              style={{ background: heatColor(level(cell.amount)) }}
            >
              {cell.dayNum}
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex min-h-6 items-center justify-between gap-3 text-sm">
        {hovered && (
          <>
            <span className="text-muted-foreground">
              {new Date(`${hovered.date}T00:00:00`).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </span>
            <b>
              {hovered.amount > 0 ? formatCurrency(hovered.amount) : "No spend"}
            </b>
          </>
        )}
      </p>

      <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
        Less
        {LEGEND_LEVELS.map((step) => (
          <span
            key={step}
            className="h-3 w-4 rounded-sm"
            style={{ background: heatColor(step) }}
          />
        ))}
        More
      </div>
    </ReportSection>
  );
}
