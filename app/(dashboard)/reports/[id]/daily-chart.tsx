"use client";

import { format } from "date-fns";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { CHART_TICK, CHART_TOOLTIP_STYLE } from "@/lib/chart-theme";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { DailyTotal } from "@/lib/report-service";
import { ReportSection } from "./report-section";

function formatDay(value: string, pattern: string) {
  const date = new Date(value);
  return isNaN(date.getTime()) ? value : format(date, pattern);
}

export function DailyChart({ dailyTotals }: { dailyTotals: DailyTotal[] }) {
  const formatCurrency = useFormattedCurrency();

  return (
    <div className="border-b">
      <ReportSection title="Daily spending">
        {(inView) => (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTotals} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="reportDailyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="var(--chart-teal)" stopOpacity={0.32} />
                    <stop offset="1" stopColor="var(--chart-teal)" stopOpacity={0.025} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={CHART_TICK}
                  tickLine={false}
                  tickFormatter={(v) => formatDay(v, "d MMM")}
                />
                <YAxis
                  tick={CHART_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCurrency(v)}
                  width={72}
                />
                <Tooltip
                  formatter={(v: number) => [formatCurrency(v), "Spent"]}
                  labelFormatter={(label) => formatDay(label, "EEEE, MMMM d")}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="var(--chart-teal)"
                  strokeWidth={2.6}
                  fill="url(#reportDailyGrad)"
                  dot={false}
                  activeDot={{ r: 5 }}
                  isAnimationActive={inView}
                  animationDuration={1000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </ReportSection>
    </div>
  );
}
