"use client";

import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { CHART_TICK, CHART_TOOLTIP_STYLE } from "@/lib/chart-theme";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { WeekdaySpend } from "@/lib/report-insights";
import { ReportSection } from "./report-section";

export function WeekdayChart({ weekdays }: { weekdays: WeekdaySpend[] }) {
  const formatCurrency = useFormattedCurrency();
  const maxAmount = Math.max(...weekdays.map((w) => w.amount), 1);

  return (
    <ReportSection title="By weekday">
      {(inView) => (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekdays} margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="day" tick={CHART_TICK} tickLine={false} />
              <YAxis
                tick={CHART_TICK}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => formatCurrency(v)}
                width={68}
              />
              <Tooltip
                formatter={(v: number) => [formatCurrency(v), "Spent"]}
                contentStyle={CHART_TOOLTIP_STYLE}
                cursor={{ fill: "var(--muted)" }}
              />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]} isAnimationActive={inView} animationDuration={700}>
                {weekdays.map((entry) => (
                  <Cell
                    key={entry.day}
                    fill="var(--chart-teal)"
                    opacity={entry.amount === maxAmount ? 1 : 0.55}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ReportSection>
  );
}
