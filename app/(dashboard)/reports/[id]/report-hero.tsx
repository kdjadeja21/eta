"use client";

import { format } from "date-fns";
import { Minus, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import CountUp from "@/components/count-up";
import { PrivacyToggle } from "@/components/sky/hero-controls";
import type { Report } from "@/lib/report-service";
import type { MoMComparison, Trend } from "@/lib/report-insights";

interface ReportHeroProps {
  report: Report;
  comparison: MoMComparison | null;
}

export function ReportHero({ report, comparison }: ReportHeroProps) {
  const { summary } = report;

  return (
    <>
      <h1 className="daily-display text-3xl md:text-5xl">{report.monthLabel}</h1>
      <div className="mt-1 flex items-center gap-2.5">
        <p
          className="daily-numeric text-5xl leading-tight tracking-[-0.065em] md:text-7xl"
          aria-label="Total spent"
        >
          <CountUp end={summary.totalSpent} duration={600} dimDecimals />
        </p>
        <PrivacyToggle />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:text-base">
        {comparison && (
          <span className="daily-step inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold">
            <Change trend={comparison.trend} percent={comparison.totalDeltaPct} />
          </span>
        )}
        <span>
          <b>
            <CountUp end={summary.avgDaily} duration={600} />
          </b>{" "}
          per day
        </span>
        <span>
          <b>{summary.transactionCount}</b> transaction
          {summary.transactionCount === 1 ? "" : "s"}
        </span>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[13px]">
        <span>
          Generated {format(report.generatedAt, "MMM dd, yyyy 'at' h:mm a")}
        </span>
        {report.aiCategorizedCount > 0 && (
          <span className="flex items-center gap-1">
            <Sparkles className="size-3.5" aria-hidden />
            {report.aiCategorizedCount} AI-categorized
          </span>
        )}
      </p>
    </>
  );
}

function Change({ trend, percent }: { trend: Trend; percent: number }) {
  const amount = `${Math.abs(percent).toFixed(1)}% vs last month`;

  switch (trend) {
    case "up":
    case "new":
      return (
        <>
          <TrendingUp className="size-4 text-destructive" aria-hidden />
          {amount}
        </>
      );
    case "down":
      return (
        <>
          <TrendingDown className="daily-delta size-4" aria-hidden />
          {amount}
        </>
      );
    case "flat":
      return (
        <>
          <Minus className="size-4" aria-hidden />
          Similar to last month
        </>
      );
    default: {
      const exhaustive: never = trend;
      return exhaustive;
    }
  }
}
