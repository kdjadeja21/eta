"use client";

import type { CSSProperties } from "react";
import CountUp from "@/components/count-up";
import { PrivacyToggle } from "@/components/sky/hero-controls";
import { useFormattedCurrency } from "@/lib/currency-utils";

export function HeroAmount({
  amount,
  isLoading,
  motion,
}: {
  amount: number;
  isLoading: boolean;
  motion?: boolean;
}) {
  const formatCurrency = useFormattedCurrency();
  const digits = formatCurrency(amount).replace(/[.,]\d{2}(?=\D*$)/, "").length;
  const formattedGhostAmount = formatCurrency(1000).replace(
    /[.,]\d{2}(?=\D*$)/,
    "",
  );
  const ghostLabel = formattedGhostAmount.replace(/\d/g, "—");
  const ghostDigits = formattedGhostAmount.length;

  return (
    <div
      {...(motion ? { "data-day-motion": true } : {})}
      className="mt-1 flex items-center gap-2.5 md:mt-1.5 max-[741px]:mt-0"
    >
      {isLoading ? (
        <div
          role="status"
          aria-label="Loading total spent"
          className="daily-numeric text-[length:min(clamp(2.5rem,5.95svh,3.7rem),calc(68vw/var(--digits)))] leading-[1.15] max-[741px]:leading-[1.1] tracking-[-0.04em] whitespace-nowrap md:text-[length:min(6.1vw,9svh,calc(71vw/var(--digits)),6rem)] [@media(max-width:740px)_and_(max-height:720px)]:text-[length:min(2.35rem,calc(68vw/var(--digits)))]"
          style={{ "--digits": Math.max(ghostDigits, 3) } as CSSProperties}
        >
          <span
            aria-hidden="true"
            className="daily-amount-ghost select-none tabular-nums"
          >
            {ghostLabel}
          </span>
        </div>
      ) : (
        <h1
          aria-label={`Total spent ${formatCurrency(amount)}`}
          className="daily-numeric text-[length:min(clamp(2.5rem,5.95svh,3.7rem),calc(68vw/var(--digits)))] leading-[1.15] max-[741px]:leading-[1.1] tracking-[-0.065em] whitespace-nowrap md:text-[length:min(6.1vw,9svh,calc(71vw/var(--digits)),6rem)] [@media(max-width:740px)_and_(max-height:720px)]:text-[length:min(2.35rem,calc(68vw/var(--digits)))]"
          style={{ "--digits": Math.max(digits, 3) } as CSSProperties}
        >
          <span aria-hidden="true">
            <CountUp end={amount} duration={600} dimDecimals />
          </span>
        </h1>
      )}
      {!isLoading && <PrivacyToggle />}
    </div>
  );
}
