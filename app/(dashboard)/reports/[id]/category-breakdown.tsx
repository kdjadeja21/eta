"use client";

import { useState } from "react";
import { BarChart3, PieChart as PieIcon } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useCurrency } from "@/components/currency-context";
import { CHART_COLORS, CHART_TICK, CHART_TOOLTIP_STYLE } from "@/lib/chart-theme";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { CategoryBreakdown } from "@/lib/report-service";
import { cn } from "@/lib/utils";
import { ReportSection, ToggleGroup } from "./report-section";

interface CategoryBreakdownProps {
  categories: CategoryBreakdown[];
}

type ViewMode = "donut" | "bar";
type Metric = "amount" | "pct";

export function CategoryBreakdownChart({ categories }: CategoryBreakdownProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("donut");
  const [metric, setMetric] = useState<Metric>("amount");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const formatCurrency = useFormattedCurrency();
  const { currency } = useCurrency();

  const chartData = categories.slice(0, 10).map((c, i) => ({
    name: c.category,
    value: metric === "amount" ? c.amount : c.percentage,
    rawAmount: c.amount,
    pct: c.percentage,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className="p-2.5" style={CHART_TOOLTIP_STYLE}>
        <p className="font-bold">{d.name}</p>
        <p>{formatCurrency(d.rawAmount)}</p>
        <p className="text-muted-foreground">{d.pct.toFixed(1)}% of total</p>
      </div>
    );
  };

  return (
    <div className="border-b">
      <ReportSection
        title="Categories"
        action={
          <div className="flex gap-2">
            <ToggleGroup<Metric>
              label="Measure"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "amount", label: "Amount", content: currency.symbol },
                { value: "pct", label: "Percentage", content: "%" },
              ]}
            />
            <ToggleGroup<ViewMode>
              label="Chart type"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "donut", label: "Donut chart", content: <PieIcon className="size-4" /> },
                { value: "bar", label: "Bar chart", content: <BarChart3 className="size-4" /> },
              ]}
            />
          </div>
        }
      >
        {(inView) =>
          viewMode === "donut" ? (
            <div className="flex flex-col items-center gap-6 md:flex-row md:gap-12">
              <div className="h-56 w-full shrink-0 md:w-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={72}
                      outerRadius={100}
                      paddingAngle={1}
                      dataKey="value"
                      isAnimationActive={inView}
                      animationDuration={800}
                      onMouseEnter={(_, i) => setActiveIndex(i)}
                      onMouseLeave={() => setActiveIndex(null)}
                    >
                      {chartData.map((entry, i) => (
                        <Cell
                          key={entry.name}
                          fill={entry.color}
                          opacity={activeIndex === null || activeIndex === i ? 1 : 0.5}
                          strokeWidth={0}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full min-w-0 flex-1 divide-y">
                {chartData.map((d, i) => (
                  <li
                    key={d.name}
                    className={cn(
                      "flex items-center gap-2.5 py-2.5 text-sm transition-opacity",
                      activeIndex !== null && activeIndex !== i && "opacity-60",
                    )}
                    onMouseEnter={() => setActiveIndex(i)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
                    <span className="truncate">{d.name}</span>
                    <small className="ml-auto text-muted-foreground">{d.pct.toFixed(1)}%</small>
                    <b className="daily-numeric">{formatCurrency(d.rawAmount)}</b>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                  <XAxis
                    type="number"
                    tick={CHART_TICK}
                    tickFormatter={(v) =>
                      metric === "amount" ? formatCurrency(v) : `${v.toFixed(0)}%`
                    }
                  />
                  <YAxis type="category" dataKey="name" tick={CHART_TICK} width={96} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--muted)" }} />
                  <Bar
                    dataKey="value"
                    radius={[0, 6, 6, 0]}
                    isAnimationActive={inView}
                    animationDuration={700}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )
        }
      </ReportSection>
    </div>
  );
}
