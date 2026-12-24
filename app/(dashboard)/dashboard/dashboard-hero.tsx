"use client";

import type { CSSProperties } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sprout,
} from "lucide-react";
import { differenceInCalendarDays } from "date-fns";
import { useAmountPrivacy } from "@/components/amount-privacy";
import CountUp from "@/components/count-up";
import { PrivacyToggle, StepButton } from "@/components/sky/hero-controls";
import { SkyInsights, type InsightSlide } from "@/components/sky/insights";
import { SkyLandscape } from "@/components/sky/landscape";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { countExpenseFastDaysInInterval, buildDailyTotals } from "@/lib/expense-fast-utils";
import {
  groupTotals,
  periodEnd,
  periodLabel,
  sumAmounts,
} from "./dashboard-data";

interface DashboardHeroProps {
  expenses: OptimisticExpense[];
  from: Date;
  to: Date;
  isLoading: boolean;
  canReset: boolean;
  canGoNext: boolean;
  onPickDates: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
}

export function DashboardHero({
  expenses,
  from,
  to,
  isLoading,
  canReset,
  canGoNext,
  onPickDates,
  onPrev,
  onNext,
  onReset,
}: DashboardHeroProps) {
  const formatCurrency = useFormattedCurrency();
  const { isHidden } = useAmountPrivacy();
  const total = sumAmounts(expenses);
  const digits = formatCurrency(total).replace(/[.,]\d{2}(?=\D*$)/, "").length;

  return (
    <section className="daily-on-sky daily-hero relative isolate flex min-h-[clamp(285px,36svh,380px)] flex-col max-[741px]:min-h-[clamp(285px,36svh,355px)]">
      <SkyLandscape variant="overview" />
      <div className="daily-shade" aria-hidden />
      <div className="daily-wrap my-auto pb-7 md:pb-8 max-[741px]:my-0 max-[741px]:pb-0">
        <div className="flex items-center gap-2.5 max-[741px]:h-[clamp(34px,4.65svh,44px)] [@media(max-width:740px)_and_(max-height:720px)]:h-[33px]">
          <button
            type="button"
            onClick={onPickDates}
            aria-label={`Change date range, ${periodLabel(from, to)}`}
            className="mr-auto flex min-h-9 cursor-pointer items-center gap-2 text-left font-bold md:mr-2 md:text-[17px]"
          >
            <CalendarDays className="size-[18px] shrink-0" aria-hidden />
            {periodLabel(from, to)}
            <ChevronDown className="size-4 shrink-0" aria-hidden />
          </button>
          {canReset && (
            <button
              type="button"
              onClick={onReset}
              title="Reset to this month"
              className="cursor-pointer text-[13px] font-bold underline underline-offset-4 md:order-last md:ml-2"
            >
              Reset
            </button>
          )}
          <StepButton label="Previous period" onClick={onPrev}>
            <ChevronLeft className="size-4" />
          </StepButton>
          <StepButton
            label="Next period"
            onClick={onNext}
            disabled={!canGoNext}
          >
            <ChevronRight className="size-4" />
          </StepButton>
        </div>

        <div className="mt-1 flex items-center gap-2.5 md:mt-1.5 max-[741px]:mt-0">
          {isLoading ? (
            <div className="h-11 w-48 animate-pulse rounded-2xl bg-current/10 md:h-20 md:w-64" />
          ) : (
            <h1
              aria-label={`Total spent ${formatCurrency(total)}`}
              className="daily-numeric text-[length:min(3rem,calc(79vw/var(--digits)))] leading-[1.15] max-[741px]:leading-[1.1] tracking-[-0.065em] whitespace-nowrap md:text-[length:min(5rem,8.7svh,6vw,calc(70vw/var(--digits)))]"
              style={{ "--digits": Math.max(digits, 3) } as CSSProperties}
            >
              <span aria-hidden="true">
                <CountUp end={total} duration={600} dimDecimals />
              </span>
            </h1>
          )}
          <PrivacyToggle />
        </div>

        <div className="mt-1 min-h-6 md:mt-2">
          {isHidden || isLoading || expenses.length === 0 ? (
            <p className="text-sm md:text-base">
              {isLoading
                ? "Loading expenses…"
                : isHidden
                  ? "Total spent"
                  : "No expenses in this period"}
            </p>
          ) : (
            <SkyInsights slides={buildSlides(expenses, from, to, formatCurrency)} />
          )}
        </div>
      </div>
    </section>
  );
}

function buildSlides(
  expenses: OptimisticExpense[],
  from: Date,
  to: Date,
  formatCurrency: (amount: number) => string,
): InsightSlide[] {
  const end = periodEnd(expenses, from, to);
  const days = differenceInCalendarDays(end, from) + 1;
  const vacant = countExpenseFastDaysInInterval(
    buildDailyTotals(expenses),
    from,
    end,
  );
  const [topCategory] = groupTotals(expenses, "category");
  const [topMethod] = groupTotals(expenses, "paidBy");

  return [
    {
      label: "Daily average and no-spend days",
      content: (
        <span className="flex flex-wrap items-center gap-x-2">
          <span>
            <b>{formatCurrency(sumAmounts(expenses) / days)}</b> per day
          </span>
          <span className="h-4 w-px bg-current opacity-30" aria-hidden />
          <span className="flex items-center gap-1.5">
            <Sprout className="daily-delta size-[18px] shrink-0" aria-hidden />
            <b className="daily-delta">
              {vacant} no-spend day{vacant === 1 ? "" : "s"}
            </b>
          </span>
        </span>
      ),
    },
    {
      label: "Top category and payment method",
      content: (
        <span className="flex flex-wrap items-center gap-x-2">
          <span>
            Top category <b>{topCategory?.[0]}</b>
          </span>
          <span className="h-4 w-px bg-current opacity-30" aria-hidden />
          <span>
            Top payment <b>{topMethod?.[0]}</b>
          </span>
        </span>
      ),
    },
  ];
}
