"use client";

import { CHART_COLORS } from "@/lib/chart-theme";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { ReportSummary } from "@/lib/report-service";
import { ReportSection } from "./report-section";

export function PaymentMethods({ summary }: { summary: ReportSummary }) {
  const formatCurrency = useFormattedCurrency();
  const sorted = [...summary.byPaymentMethod].sort((a, b) => b.amount - a.amount);

  return (
    <ReportSection title="Payment methods">
      {(inView) => (
        <ul className="space-y-4">
          {sorted.map((method, i) => {
            const pct =
              summary.totalSpent > 0 ? (method.amount / summary.totalSpent) * 100 : 0;
            const color = CHART_COLORS[i % CHART_COLORS.length];

            return (
              <li key={method.paidBy}>
                <div className="flex items-center gap-2.5 text-sm">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />
                  <span className="truncate">{method.paidBy}</span>
                  <small className="ml-auto text-muted-foreground">
                    {method.count} txn
                  </small>
                  <b className="daily-numeric">{formatCurrency(method.amount)}</b>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-[width] duration-700"
                    style={{
                      width: inView ? `${pct}%` : "0%",
                      background: color,
                      transitionDelay: `${i * 80}ms`,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </ReportSection>
  );
}
