"use client";

import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useAmountPrivacy } from "@/components/amount-privacy";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { cn } from "@/lib/utils";
import { FACETS, facetLabel, groupTotals, type FacetKey } from "./dashboard-data";
import { ChartPlaceholder } from "./trend-chart";

const COLORS = [
  "var(--chart-teal)",
  "var(--chart-amber)",
  "#89a2da",
  "#b495d5",
  "#d87e70",
  "#84af64",
  "#5fabc3",
  "#c0895a",
  "#888da4",
];

export function Breakdown({
  expenses,
  onSelect,
}: {
  expenses: OptimisticExpense[];
  onSelect: (key: FacetKey, value: string) => void;
}) {
  const [group, setGroup] = useState<FacetKey>("type");
  const [hovered, setHovered] = useState<number | null>(null);
  const { isHidden } = useAmountPrivacy();
  const formatCurrency = useFormattedCurrency();
  const sweepId = useId();

  const slices = groupTotals(expenses, group);
  const total = slices.reduce((sum, [, amount]) => sum + amount, 0);
  const percentOf = (amount: number) => (amount * 100) / total;
  const focused = slices[hovered ?? 0];
  const groupLabel = FACETS.find(({ key }) => key === group)!.label;

  // Circles are reused by position and never removed, so a regrouped ring
  // resizes its slices and surplus ones shrink away.
  const [ringSize, setRingSize] = useState(slices.length);
  if (slices.length > ringSize) setRingSize(slices.length);
  let offset = 0;

  return (
    <section className="min-w-0">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h2 className="daily-display text-2xl md:text-3xl">Breakdown</h2>
        <DropdownMenu>
          <DropdownMenuTrigger className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] bg-muted px-3 text-sm font-bold">
            By {groupLabel.toLowerCase()}
            <ChevronDown className="size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            {FACETS.map(({ key, label }) => (
              <DropdownMenuItem
                key={key}
                onClick={() => {
                  setGroup(key);
                  setHovered(null);
                }}
                className="cursor-pointer justify-between gap-3"
              >
                {label}
                {key === group && <Check className="size-3.5" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="h-[184px] md:h-[clamp(216px,25svh,248px)]">
        {isHidden || total <= 0 ? (
          <ChartPlaceholder isHidden={isHidden} />
        ) : (
          <div className="flex h-full items-center justify-evenly gap-[6%] pt-3">
            <div className="relative w-[42%] max-w-[155px] shrink-0 lg:max-w-[200px]">
              <svg
                viewBox="0 0 200 200"
                fill="none"
                strokeWidth="25"
                className="w-full -rotate-90 overflow-visible"
                aria-hidden
              >
                <mask
                  id={sweepId}
                  maskUnits="userSpaceOnUse"
                  x="-10"
                  y="-10"
                  width="220"
                  height="220"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="85"
                    pathLength="100"
                    stroke="white"
                    strokeWidth="29"
                    className="chart-sweep"
                  />
                </mask>
                <g mask={`url(#${sweepId})`}>
                  {Array.from({ length: ringSize }, (_, i) => {
                    const percent = i < slices.length ? percentOf(slices[i][1]) : 0;
                    const gap =
                      slices.length === 1 ? 0 : Math.min(percent * 0.25, 0.72);
                    const start = offset;
                    offset += percent;
                    return (
                      <circle
                        key={i}
                        cx="100"
                        cy="100"
                        r="85"
                        pathLength="100"
                        stroke={COLORS[i % COLORS.length]}
                        style={{
                          strokeDasharray: `${percent - gap} ${100 - percent + gap}`,
                          strokeDashoffset: -start - gap / 2,
                        }}
                        opacity={hovered === null || hovered === i ? 1 : 0.5}
                        className="chart-slice"
                        onPointerEnter={() => setHovered(i)}
                        onPointerLeave={() => setHovered(null)}
                      />
                    );
                  })}
                </g>
              </svg>
              {focused && (
                <div
                  key={group}
                  className="chart-fade pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
                >
                  <b className="daily-numeric text-xl lg:text-3xl">
                    {percentOf(focused[1]).toFixed(1)}%
                  </b>
                  <span className="max-w-[64%] truncate text-sm text-muted-foreground">
                    {facetLabel(group, focused[0])}
                  </span>
                </div>
              )}
            </div>
            <ul
              key={group}
              className="chart-fade max-h-full min-w-0 flex-1 divide-y overflow-auto max-md:max-w-[245px]"
            >
              {slices.map(([value, amount], i) => (
                <li key={value}>
                  <button
                    type="button"
                    title="Show matching transactions"
                    onClick={() => onSelect(group, value)}
                    onPointerEnter={() => setHovered(i)}
                    onPointerLeave={() => setHovered(null)}
                    onFocus={() => setHovered(i)}
                    onBlur={() => setHovered(null)}
                    className={cn(
                      "grid w-full cursor-pointer grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-x-2 text-left transition-opacity hover:text-primary",
                      slices.length > 2 ? "py-2 text-sm" : "py-3.5",
                      hovered !== null && hovered !== i && "opacity-60",
                    )}
                  >
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: COLORS[i % COLORS.length] }}
                    />
                    <span className="truncate">{facetLabel(group, value)}</span>
                    <small className="text-muted-foreground">
                      {percentOf(amount).toFixed(1)}%
                    </small>
                    <b className="daily-numeric col-span-2 col-start-2 break-words">
                      {formatCurrency(amount)}
                    </b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
