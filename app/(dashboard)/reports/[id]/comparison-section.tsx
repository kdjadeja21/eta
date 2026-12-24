"use client";

import type { ReactNode } from "react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { MoMComparison, Trend } from "@/lib/report-insights";
import type { Report } from "@/lib/report-service";
import { cn } from "@/lib/utils";
import { ReportSection } from "./report-section";

interface ComparisonSectionProps {
  comparison: MoMComparison;
  currentReport: Report;
  previousReport: Report;
}

function TrendIcon({ trend }: { trend: Trend }) {
  if (trend === "up") return <TrendingUp className="size-4 shrink-0 text-destructive" />;
  if (trend === "down") return <TrendingDown className="size-4 shrink-0 text-primary" />;
  return <Minus className="size-4 shrink-0 text-muted-foreground" />;
}

function deltaColor(trend: Trend, inverted = false): string {
  if (trend === "flat") return "text-muted-foreground";
  const isGood = inverted ? trend === "up" : trend === "down";
  return isGood ? "text-primary" : "text-destructive";
}

function shiftTrend(points: number): Trend {
  return points > 1 ? "up" : points < -1 ? "down" : "flat";
}

export function ComparisonSection({
  comparison,
  currentReport,
  previousReport,
}: ComparisonSectionProps) {
  const formatCurrency = useFormattedCurrency();
  const { trend, totalDelta, totalDeltaPct } = comparison;
  const sign = trend === "up" ? "+" : trend === "down" ? "−" : "";

  return (
    <ReportSection
      title={`vs ${previousReport.monthLabel}`}
      description="Month-over-month comparison"
    >
      <dl className="grid grid-cols-2 gap-4 border-b pb-4 md:grid-cols-4">
        <Stat label="Total spend change">
          <dd className={cn("daily-numeric text-2xl", deltaColor(trend))}>
            {trend === "flat" ? "—" : `${sign}${Math.abs(totalDeltaPct).toFixed(1)}%`}
          </dd>
          <dd className="text-xs text-muted-foreground">
            {trend === "flat"
              ? "Similar spend"
              : `${formatCurrency(Math.abs(totalDelta))} ${trend === "up" ? "more" : "less"}`}
          </dd>
        </Stat>
        <Stat label={previousReport.monthLabel}>
          <dd className="daily-numeric text-2xl">
            {formatCurrency(previousReport.summary.totalSpent)}
          </dd>
          <dd className="text-xs text-muted-foreground">
            {currentReport.monthLabel}: {formatCurrency(currentReport.summary.totalSpent)}
          </dd>
        </Stat>
        <ShiftStat label="Needs %" points={comparison.needsDeltaPct} inverted />
        <ShiftStat label="Wants %" points={comparison.wantsDeltaPct} />
      </dl>

      <h3 className="mt-4 text-sm font-bold">Category trends</h3>
      <ul className="divide-y">
        {comparison.categoryTrends.map((item) => (
          <li key={item.category} className="flex items-center gap-2.5 py-2.5 text-sm">
            <TrendIcon trend={item.trend} />
            <span className="truncate">{item.category}</span>
            {item.trend === "new" && (
              <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                NEW
              </span>
            )}
            <small className="ml-auto shrink-0 text-muted-foreground">
              {item.previousAmount > 0 ? formatCurrency(item.previousAmount) : "—"}
            </small>
            <b className="daily-numeric shrink-0">{formatCurrency(item.currentAmount)}</b>
            <span className={cn("w-12 shrink-0 text-right text-xs font-bold", deltaColor(item.trend))}>
              {item.trend !== "flat" && item.trend !== "new" &&
                `${item.deltaPct > 0 ? "+" : ""}${item.deltaPct.toFixed(0)}%`}
            </span>
          </li>
        ))}
      </ul>
    </ReportSection>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      {children}
    </div>
  );
}

function ShiftStat({
  label,
  points,
  inverted,
}: {
  label: string;
  points: number;
  inverted?: boolean;
}) {
  const trend = shiftTrend(points);

  return (
    <Stat label={label}>
      <dd className={cn("daily-numeric flex items-center gap-1.5 text-2xl", deltaColor(trend, inverted))}>
        <TrendIcon trend={trend} />
        {points > 0 ? "+" : ""}
        {points.toFixed(1)}pp
      </dd>
      <dd className="text-xs text-muted-foreground">vs prev month</dd>
    </Stat>
  );
}
