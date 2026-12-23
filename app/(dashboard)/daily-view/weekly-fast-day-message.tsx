"use client";

import { Sprout } from "lucide-react";
import { useFormattedCurrency } from "@/lib/currency-utils";

interface WeeklyFastDayMessageProps {
  count: number;
  isLoading: boolean;
}

export function WeeklyFastDayMessage({
  count,
  isLoading,
}: WeeklyFastDayMessageProps) {
  const formatCurrency = useFormattedCurrency();

  if (isLoading) return <span>Checking this week…</span>;

  const goalMet = count >= 1;
  const dayLabel = count === 1 ? "day" : "days";

  return (
    <>
      <Sprout className="daily-delta size-[18px] shrink-0" aria-hidden />
      {goalMet ? (
        <span>
          Great job! You&apos;ve already fasted for{" "}
          <b className="daily-delta tabular-nums">
            {count} {dayLabel}
          </b>{" "}
          this week.
        </span>
      ) : (
        <span>
          Fast at least one day this week — no completed days at{" "}
          <b className="tabular-nums">{formatCurrency(0)}</b> yet.
        </span>
      )}
    </>
  );
}
