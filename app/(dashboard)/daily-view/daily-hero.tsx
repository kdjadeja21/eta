"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sprout,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { format, isThisYear, isToday, isYesterday } from "date-fns";
import { useAmountPrivacy } from "@/components/amount-privacy";
import { HeroAmount } from "@/components/sky/hero-amount";
import { StepButton } from "@/components/sky/hero-controls";
import { SkyInsights, type InsightSlide } from "@/components/sky/insights";
import { SkyLandscape } from "@/components/sky/landscape";
import type { DaySwipeHandlers } from "./use-day-swipe";
import { WeeklyFastDayMessage } from "./weekly-fast-day-message";

export type DailyTrend =
  | { kind: "change"; percent: number }
  | { kind: "no-previous-spending" };

interface DailyHeroProps {
  selectedDate: Date;
  totalSpent: number;
  trend: DailyTrend | null;
  weeklyFastDayCount: number;
  isLoading: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onGoToToday: () => void;
  swipeHandlers: DaySwipeHandlers;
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
  trend,
  weeklyFastDayCount,
  isLoading,
  canGoNext,
  onPrev,
  onNext,
  onGoToToday,
  swipeHandlers,
}: DailyHeroProps) {
  const { isHidden } = useAmountPrivacy();
  const viewingToday = isToday(selectedDate);

  const slides: InsightSlide[] = [];
  if (!isLoading && trend !== null) {
    slides.push({
      label: "Daily comparison",
      content: (
        <Comparison trend={trend} viewingToday={viewingToday} />
      ),
    });
  }
  slides.push({
    label: "Weekly fast days",
    content: (
      <WeeklyFastDayMessage count={weeklyFastDayCount} />
    ),
  });

  return (
    <section
      {...swipeHandlers}
      className="daily-on-sky daily-hero relative isolate flex min-h-[clamp(270px,37svh,460px)] touch-pan-y touch-pinch-zoom flex-col max-[741px]:min-h-[clamp(300px,38svh,390px)]"
    >
      <SkyLandscape />
      <div className="daily-shade" aria-hidden />
      <div
        data-orbit-clear
        className="daily-wrap my-auto pb-7 md:pb-8 max-[741px]:my-0 max-[741px]:pb-0"
      >
        <div className="flex items-center gap-1.5 whitespace-nowrap min-[360px]:gap-2 sm:gap-2.5 max-[741px]:h-[clamp(34px,4.65svh,44px)] [@media(max-width:740px)_and_(max-height:720px)]:h-[33px]">
          <p
            data-day-motion
            className="mr-auto flex items-center gap-2 font-bold md:mr-2 md:text-[17px]"
          >
            <CalendarDays className="size-[18px] shrink-0" aria-hidden />
            <span className="inline-block">
              {dateLabel(selectedDate)}
            </span>
          </p>
          {!viewingToday && (
            <button
              type="button"
              onClick={onGoToToday}
              aria-label="Back to today"
              className="text-[13px] font-bold underline underline-offset-4 md:order-last md:ml-2"
            >
              <span className="hidden sm:inline">Back to </span>
              <span className="capitalize sm:normal-case">today</span>
            </button>
          )}
          <StepButton label="Previous day" onClick={onPrev}>
            <ChevronLeft className="size-4" />
          </StepButton>
          <StepButton label="Next day" onClick={onNext} disabled={!canGoNext}>
            <ChevronRight className="size-4" />
          </StepButton>
        </div>

        <HeroAmount amount={totalSpent} isLoading={isLoading} motion />

        <div data-day-motion className="mt-1 min-h-6 md:mt-2">
          {isHidden ? (
            <p className="text-sm md:text-base">Total spent</p>
          ) : (
            !isLoading && <SkyInsights slides={slides} />
          )}
        </div>
      </div>
    </section>
  );
}

function Comparison({
  trend,
  viewingToday,
}: {
  trend: DailyTrend;
  viewingToday: boolean;
}) {
  const reference = viewingToday ? "yesterday" : "the day before";
  switch (trend.kind) {
    case "no-previous-spending":
      return (
        <>
          <Sprout className="daily-delta size-[18px] shrink-0" aria-hidden />
          <span>
            <b className="daily-delta">No spending</b> {reference}
          </span>
        </>
      );
    case "change": {
      const { percent } = trend;
      if (percent === 0) return <>Same as {reference}</>;

      const rising = percent > 0;
      const Icon = rising ? TrendingUp : TrendingDown;
      const deltaClass = rising ? "daily-delta-up" : "daily-delta";
      return (
        <>
          <Icon className={`${deltaClass} size-[18px] shrink-0`} aria-hidden />
          <span>
            <b className={deltaClass}>
              {Math.abs(percent)}% {rising ? "more" : "less"}
            </b>{" "}
            than {reference}
          </span>
        </>
      );
    }
    default: {
      const exhaustive: never = trend;
      return exhaustive;
    }
  }
}
