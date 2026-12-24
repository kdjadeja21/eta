"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { CHART_TOOLTIP_STYLE } from "@/lib/chart-theme";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { NeedsWantsVerdict } from "@/lib/report-insights";
import type { TypeBreakdown } from "@/lib/report-service";
import { cn } from "@/lib/utils";
import { ReportSection } from "./report-section";

interface NeedsWantsGaugeProps {
  byType: TypeBreakdown;
  verdict: NeedsWantsVerdict;
}

const VERDICT_STYLES: Record<NeedsWantsVerdict["tone"], string> = {
  positive: "bg-accent text-accent-foreground",
  neutral: "bg-muted text-foreground",
  warning: "bg-destructive/15 text-destructive",
};

export function NeedsWantsGauge({ byType, verdict }: NeedsWantsGaugeProps) {
  const formatCurrency = useFormattedCurrency();

  const data = [
    { name: "Needs", value: byType.need, pct: verdict.needsPct, color: "var(--chart-teal)" },
    { name: "Wants", value: byType.want, pct: verdict.wantsPct, color: "var(--chart-amber)" },
    { name: "Not Sure", value: byType.not_sure, pct: verdict.notSurePct, color: "#888da4" },
  ].filter((d) => d.value > 0);

  return (
    <ReportSection
      title="Spending health"
      description={verdict.description}
      action={
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-bold",
            VERDICT_STYLES[verdict.tone],
          )}
        >
          {verdict.label}
        </span>
      }
    >
      {(inView) => (
        <>
          <div className="relative h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={86}
                  paddingAngle={2}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={inView}
                  animationDuration={900}
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} strokeWidth={0} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <b className="daily-numeric text-2xl">{verdict.needsPct}%</b>
              <span className="text-xs text-muted-foreground">Needs</span>
            </div>
          </div>

          <ul className="mt-3 divide-y">
            {data.map((d) => (
              <li key={d.name} className="flex items-center gap-2.5 py-2.5 text-sm">
                <span className="size-2.5 rounded-full" style={{ background: d.color }} />
                <span>{d.name}</span>
                <small className="text-muted-foreground">{d.pct}%</small>
                <b className="daily-numeric ml-auto">{formatCurrency(d.value)}</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </ReportSection>
  );
}
