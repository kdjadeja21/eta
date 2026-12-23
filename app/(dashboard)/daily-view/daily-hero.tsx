"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { format, isThisYear, isToday, isYesterday } from "date-fns";
import CountUp from "@/components/count-up";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { DailyLandscape } from "./daily-landscape";

interface DailyHeroProps {
  selectedDate: Date;
  totalSpent: number;
  trendPercent: number | null;
  isLoading: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onGoToToday: () => void;
}

function dateLabel(date: Date) {
  const day = format(date, isThisYear(date) ? "d MMM" : "d MMM yyyy");
  if (isToday(date)) return `Today, ${day}`;
  if (isYesterday(date)) return `Yesterday, ${day}`;
  return `${format(date, "EEE")}, ${day}`;
}

export function DailyHero({
  selectedDate,
  totalSpent,
  trendPercent,
  isLoading,
  canGoNext,
  onPrev,
  onNext,
  onGoToToday,
}: DailyHeroProps) {
  const formatCurrency = useFormattedCurrency();
  const viewingToday = isToday(selectedDate);
  const digits = formatCurrency(totalSpent).replace(/[.,]\d{2}(?=\D*$)/, "")
    .length;

  return (
    <section className="daily-on-sky relative isolate -mt-[4.5rem] flex min-h-[clamp(270px,37svh,460px)] flex-col pt-[4.5rem]">
      <DailyLandscape />
      <div className="daily-shade" aria-hidden />
      <div className="daily-wrap my-auto pb-7 md:pb-8">
        <div className="flex items-center gap-2.5">
          <p className="mr-auto flex items-center gap-2 font-bold md:mr-2 md:text-[17px]">
            <CalendarDays className="size-[18px] shrink-0" aria-hidden />
            {dateLabel(selectedDate)}
          </p>
          {!viewingToday && (
            <button
              type="button"
              onClick={onGoToToday}
              className="text-[13px] font-bold underline underline-offset-4 md:order-last md:ml-2"
            >
              Back to today
            </button>
          )}
          <StepButton label="Previous day" onClick={onPrev}>
            <ChevronLeft className="size-4" />
          </StepButton>
          <StepButton label="Next day" onClick={onNext} disabled={!canGoNext}>
            <ChevronRight className="size-4" />
          </StepButton>
        </div>

        {isLoading ? (
          <div className="mt-3 h-14 w-48 animate-pulse rounded-2xl bg-current/10 md:h-20 md:w-64" />
        ) : (
          <h1
            aria-label={`Total spent ${formatCurrency(totalSpent)}`}
            className="daily-numeric mt-1.5 text-[length:min(3.4rem,calc(120vw/var(--digits)))] leading-[1.15] tracking-[-0.065em] whitespace-nowrap md:text-[length:min(5rem,calc(70vw/var(--digits)))]"
            style={{ "--digits": Math.max(digits, 3) } as CSSProperties}
          >
            <span aria-hidden="true">
              <CountUp end={totalSpent} duration={600} dimDecimals />
            </span>
          </h1>
        )}

        <p className="mt-1.5 flex min-h-6 items-center gap-1.5 text-sm md:text-base">
          {!isLoading && trendPercent !== null && (
            <Comparison percent={trendPercent} viewingToday={viewingToday} />
          )}
        </p>
      </div>
    </section>
  );
}

function Comparison({
  percent,
  viewingToday,
}: {
  percent: number;
  viewingToday: boolean;
}) {
  const reference = viewingToday ? "yesterday" : "the day before";
  if (percent === 0) return <>Same as {reference}</>;

  const Icon = percent > 0 ? TrendingUp : TrendingDown;
  return (
    <>
      <Icon className="daily-delta size-[18px] shrink-0" aria-hidden />
      <span>
        <b className="daily-delta">
          {Math.abs(percent)}% {percent > 0 ? "more" : "less"}
        </b>{" "}
        than {reference}
      </span>
    </>
  );
}

function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-8 shrink-0 items-center justify-center rounded-full daily-step transition active:scale-95 disabled:opacity-40"
    >
      {children}
    </button>
  );
}
