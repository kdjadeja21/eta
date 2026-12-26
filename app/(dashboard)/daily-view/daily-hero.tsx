"use client";

import type { CSSProperties } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { format, isThisYear, isToday, isYesterday } from "date-fns";
import { useAmountPrivacy } from "@/components/amount-privacy";
import CountUp from "@/components/count-up";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { PrivacyToggle, StepButton } from "@/components/sky/hero-controls";
import { SkyInsights, type InsightSlide } from "@/components/sky/insights";
import { SkyLandscape } from "@/components/sky/landscape";
import type { DaySwipeHandlers } from "./use-day-swipe";
import { WeeklyFastDayMessage } from "./weekly-fast-day-message";

interface DailyHeroProps {
  selectedDate: Date;
  totalSpent: number;
  trendPercent: number | null;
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
  trendPercent,
  weeklyFastDayCount,
  isLoading,
  canGoNext,
  onPrev,
  onNext,
  onGoToToday,
  swipeHandlers,
}: DailyHeroProps) {
  const formatCurrency = useFormattedCurrency();
  const { isHidden } = useAmountPrivacy();
  const viewingToday = isToday(selectedDate);
  const digits = formatCurrency(totalSpent).replace(/[.,]\d{2}(?=\D*$)/, "")
    .length;
  const formattedGhostAmount = formatCurrency(1000);
  const ghostLabel = formattedGhostAmount.replace(/\d/g, "—");
  const ghostParts = ghostLabel.match(/^(.*)([.,]—{2})(\D*)$/);
  const ghostDigits = formattedGhostAmount.replace(/[.,]\d{2}(?=\D*$)/, "").length;

  const slides: InsightSlide[] = [];
  if (!isLoading && trendPercent !== null) {
    slides.push({
      label: "Daily comparison",
      content: (
        <Comparison percent={trendPercent} viewingToday={viewingToday} />
      ),
    });
  }
  slides.push({
    label: "Weekly fast days",
    content: (
      <WeeklyFastDayMessage
        count={weeklyFastDayCount}
        isLoading={isLoading}
      />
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
          <p className="mr-auto flex items-center gap-2 font-bold md:mr-2 md:text-[17px]">
            <CalendarDays className="size-[18px] shrink-0" aria-hidden />
            <span data-day-motion className="inline-block">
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

        <div data-day-motion className="mt-1 flex items-center gap-2.5 md:mt-1.5 max-[741px]:mt-0">
          {isLoading ? (
            <div
              role="status"
              aria-label="Loading total spent"
              className="daily-numeric text-[length:min(clamp(2.5rem,5.95svh,3.7rem),calc(68vw/var(--digits)))] leading-[1.15] max-[741px]:leading-[1.1] tracking-[-0.04em] whitespace-nowrap md:text-[length:min(6.1vw,9svh,calc(71vw/var(--digits)),6rem)] [@media(max-width:740px)_and_(max-height:720px)]:text-[length:min(2.35rem,calc(68vw/var(--digits)))]"
              style={{ "--digits": Math.max(ghostDigits, 3) } as CSSProperties}
            >
              <span aria-hidden="true" className="daily-amount-ghost select-none tabular-nums">
                {ghostParts ? (
                  <>
                    {ghostParts[1]}
                    <span className="opacity-55">{ghostParts[2]}</span>
                    {ghostParts[3]}
                  </>
                ) : (
                  ghostLabel
                )}
              </span>
            </div>
          ) : (
            <h1
              aria-label={`Total spent ${formatCurrency(totalSpent)}`}
              className="daily-numeric text-[length:min(clamp(2.5rem,5.95svh,3.7rem),calc(68vw/var(--digits)))] leading-[1.15] max-[741px]:leading-[1.1] tracking-[-0.065em] whitespace-nowrap md:text-[length:min(6.1vw,9svh,calc(71vw/var(--digits)),6rem)] [@media(max-width:740px)_and_(max-height:720px)]:text-[length:min(2.35rem,calc(68vw/var(--digits)))]"
              style={{ "--digits": Math.max(digits, 3) } as CSSProperties}
            >
              <span aria-hidden="true">
                <CountUp end={totalSpent} duration={600} dimDecimals />
              </span>
            </h1>
          )}
          <PrivacyToggle />
        </div>

        <div data-day-motion className="mt-1 min-h-6 md:mt-2">
          {isHidden ? (
            <p className="text-sm md:text-base">Total spent</p>
          ) : (
            <SkyInsights slides={slides} />
          )}
        </div>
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
