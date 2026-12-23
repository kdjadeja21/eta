"use client";

import { Sprout } from "lucide-react";

interface WeeklyFastDayMessageProps {
  count: number;
  isLoading: boolean;
}

export function WeeklyFastDayMessage({
  count,
  isLoading,
}: WeeklyFastDayMessageProps) {
  if (isLoading) return <span>Checking this week…</span>;

  const goalMet = count >= 1;
  const dayLabel = count === 1 ? "day" : "days";

  return (
    <>
      <Sprout className="daily-delta size-[18px] shrink-0" aria-hidden />
      {goalMet ? (
        <span>
          <b className="daily-delta tabular-nums">
            {count} fast {dayLabel}
          </b>{" "}
          this week. Nice!
        </span>
      ) : (
        <span>No fast day yet this week</span>
      )}
    </>
  );
}
