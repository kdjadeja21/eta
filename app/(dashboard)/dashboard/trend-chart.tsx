"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { format } from "date-fns";
import { ChartColumn, EyeOff, Leaf, Spline } from "lucide-react";
import { useAmountPrivacy } from "@/components/amount-privacy";
import { useCurrency } from "@/components/currency-context";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { cn } from "@/lib/utils";
import { buildSeries, type Bucket } from "./dashboard-data";

const WIDTH = 600;
const HEIGHT = 170;
const TICK_STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const MAX_DATE_LABELS = 7;

type Mode = "line" | "bars";

const MODES = [
  { mode: "line", label: "Line chart", icon: Spline },
  { mode: "bars", label: "Bar chart", icon: ChartColumn },
] as const;

export function TrendChart({
  expenses,
  from,
  to,
}: {
  expenses: OptimisticExpense[];
  from: Date;
  to: Date;
}) {
  const [mode, setMode] = useState<Mode>("line");
  const { isHidden } = useAmountPrivacy();

  return (
    <section className="min-w-0">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h2 className="daily-display text-2xl md:text-3xl">Daily spending</h2>
        <div className="flex rounded-xl bg-muted p-[3px]">
          {MODES.map(({ mode: option, label, icon: Icon }) => (
            <button
              key={option}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={mode === option}
              onClick={() => setMode(option)}
              className={cn(
                "flex h-[30px] w-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground",
                mode === option && "bg-background text-primary shadow-sm",
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
            </button>
          ))}
        </div>
      </div>
      <div className="relative h-[190px] md:h-[clamp(216px,25svh,248px)]">
        {isHidden || expenses.length === 0 ? (
          <ChartPlaceholder isHidden={isHidden} />
        ) : (
          <Plot
            key={`${mode}-${from.getTime()}-${to.getTime()}`}
            {...buildSeries(expenses, from, to)}
            mode={mode}
          />
        )}
      </div>
    </section>
  );
}

export function ChartPlaceholder({ isHidden }: { isHidden: boolean }) {
  const Icon = isHidden ? EyeOff : Leaf;
  return (
    <div className="flex h-full min-h-44 items-center justify-center gap-3 text-muted-foreground">
      <Icon className="size-6" aria-hidden />
      {isHidden ? "Amounts hidden" : "No expenses in this period"}
    </div>
  );
}

function bucketLabel({ start, end }: Bucket) {
  return start.getTime() === end.getTime()
    ? format(start, "d MMM")
    : `${format(start, "d MMM")} – ${format(end, "d MMM")}`;
}

/** Curve through every point that never overshoots a daily total. */
function smoothPath(points: [number, number][], dx: number) {
  const slope = (i: number) => {
    if (i === 0) return (points[1][1] - points[0][1]) / dx;
    if (i === points.length - 1) return (points[i][1] - points[i - 1][1]) / dx;
    const before = points[i][1] - points[i - 1][1];
    const after = points[i + 1][1] - points[i][1];
    return before * after <= 0
      ? 0
      : (2 * before * after) / ((before + after) * dx);
  };

  return points.slice(1).reduce((path, [x, y], i) => {
    const [px, py] = points[i];
    const curve = [
      px + dx / 3,
      py + (slope(i) * dx) / 3,
      x - dx / 3,
      y - (slope(i + 1) * dx) / 3,
      x,
      y,
    ];
    return `${path} C${curve.join(" ")}`;
  }, `M${points[0].join(" ")}`);
}

function Plot({
  buckets,
  size,
  mode,
}: {
  buckets: Bucket[];
  size: number;
  mode: Mode;
}) {
  const formatCurrency = useFormattedCurrency();
  const { currency } = useCurrency();
  const [active, setActive] = useState<number | null>(null);

  const last = buckets.length - 1;
  const peak = Math.max(...buckets.map((bucket) => bucket.amount), 1);
  const power = 10 ** Math.floor(Math.log10(peak / 4));
  const tick =
    TICK_STEPS.find((step) => step * power >= peak / 4)! * power;
  const isBars = mode === "bars" || buckets.length === 1;
  const dx = WIDTH / (isBars ? buckets.length : last);
  const points = buckets.map(({ amount }, i): [number, number] => [
    (i + (isBars ? 0.5 : 0)) * dx,
    HEIGHT - (HEIGHT * amount) / (4 * tick),
  ]);
  const left = (i: number) => (points[i][0] / WIDTH) * 100;
  const top = (i: number) => (points[i][1] / HEIGHT) * 100;

  const labelCount = Math.min(MAX_DATE_LABELS, buckets.length);
  const labels = Array.from({ length: labelCount }, (_, i) =>
    Math.round((last * i) / (labelCount - 1 || 1)),
  );

  const axisLabel = (value: number) =>
    value >= 1000
      ? `${currency.symbol}${+(value / 1000).toFixed(2)}k`
      : `${currency.symbol}${+value.toFixed(2)}`;

  const inspect = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    let nearest = 0;
    points.forEach(([px], i) => {
      if (Math.abs(px - x) < Math.abs(points[nearest][0] - x)) nearest = i;
    });
    setActive(nearest);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    const current = active ?? last;
    const targets: Record<string, number> = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, target)));
  };

  const focused = active ?? last;
  const line = isBars ? "" : smoothPath(points, dx);

  return (
    <>
      {size > 1 && (
        <small className="absolute top-1 right-0 text-xs text-muted-foreground">
          {size}-day totals
        </small>
      )}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Spending by date"
        aria-valuemin={1}
        aria-valuemax={buckets.length}
        aria-valuenow={focused + 1}
        aria-valuetext={`${bucketLabel(buckets[focused])} ${formatCurrency(buckets[focused].amount)}`}
        onPointerMove={inspect}
        onPointerDown={inspect}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setActive(null);
        }}
        onFocus={() => setActive((current) => current ?? last)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
        className="absolute top-7 right-5 bottom-9 left-12 cursor-crosshair touch-pan-y outline-offset-8"
      >
        {[4, 3, 2, 1, 0].map((step) => (
          <div
            key={step}
            className={cn(
              "absolute left-0 w-full border-t border-dashed",
              step === 0 && "border-solid",
            )}
            style={{ top: `${100 - step * 25}%` }}
          >
            <span className="absolute right-full mr-2 -translate-y-1/2 text-xs whitespace-nowrap text-muted-foreground">
              {axisLabel(step * tick)}
            </span>
          </div>
        ))}
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className={cn(
            "pointer-events-none absolute inset-0 h-full w-full overflow-visible",
            !isBars && "chart-reveal",
          )}
          aria-hidden
        >
          {isBars ? (
            points.map(([x, y], i) => (
              <rect
                key={i}
                x={x - dx * 0.31}
                y={y}
                width={dx * 0.62}
                height={HEIGHT - y}
                rx="4"
                fill="var(--chart-teal)"
                className="chart-grow"
                opacity={active === null || active === i ? 1 : 0.55}
              />
            ))
          ) : (
            <>
              <defs>
                <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="var(--chart-teal)" stopOpacity=".32" />
                  <stop
                    offset="1"
                    stopColor="var(--chart-teal)"
                    stopOpacity=".025"
                  />
                </linearGradient>
              </defs>
              <path
                d={`${line} L${WIDTH} ${HEIGHT}H0Z`}
                fill="url(#trend-fill)"
              />
              <path
                d={line}
                fill="none"
                stroke="var(--chart-teal)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
        </svg>
        {labels.map((i, position) => (
          <span
            key={i}
            className={cn(
              "absolute top-full mt-2.5 -translate-x-1/2 text-xs whitespace-nowrap text-muted-foreground",
              // Every other label would collide on narrow screens.
              labelCount > 4 && position % 2 === 1 && "max-lg:hidden",
            )}
            style={{ left: `${left(i)}%` }}
          >
            {format(buckets[i].start, "d MMM")}
          </span>
        ))}
        {!isBars && (
          <span
            className="pointer-events-none absolute size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-[var(--chart-teal)] ring-4 ring-[color-mix(in_srgb,var(--chart-teal)_18%,transparent)]"
            style={{ left: `${left(focused)}%`, top: `${top(focused)}%` }}
          />
        )}
        {active !== null && (
          <>
            <span
              className="pointer-events-none absolute top-0 h-full border-l border-dashed border-[var(--chart-teal)]"
              style={{ left: `${left(active)}%` }}
            />
            <span
              className="pointer-events-none absolute z-10 rounded-xl bg-foreground px-3 py-1.5 text-center text-xs whitespace-nowrap text-background shadow-md"
              style={{
                left: `${left(active)}%`,
                top: `${top(active)}%`,
                // Shifting by the point's own position keeps the tooltip inside the plot.
                transform: `translate(-${left(active)}%, ${top(active) < 35 ? "12px" : "calc(-100% - 12px)"})`,
              }}
            >
              {bucketLabel(buckets[active])}
              <strong className="daily-numeric block text-base">
                {formatCurrency(buckets[active].amount)}
              </strong>
            </span>
          </>
        )}
      </div>
    </>
  );
}
