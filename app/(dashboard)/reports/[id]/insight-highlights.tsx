"use client";

import { useAmountPrivacy } from "@/components/amount-privacy";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { deriveHighlights } from "@/lib/report-insights";
import type { ReportSummary } from "@/lib/report-service";
import { ReportSection } from "./report-section";

interface InsightHighlightsProps {
  summary: ReportSummary;
  month: string;
}

export function InsightHighlights({ summary, month }: InsightHighlightsProps) {
  const formatCurrency = useFormattedCurrency();
  const { isHidden } = useAmountPrivacy();
  const highlights = deriveHighlights(summary, month, isHidden);

  return (
    <div className="border-b">
      <ReportSection
        title="Month highlights"
        action={
          <p className="text-sm text-muted-foreground">
            Largest expense{" "}
            <b className="daily-numeric text-xl text-foreground">
              {formatCurrency(summary.largestExpense)}
            </b>
          </p>
        }
      >
        <ul className="grid gap-x-10 gap-y-3 md:grid-cols-2">
          {highlights.map((highlight) => (
            <li key={highlight.text} className="flex items-start gap-3 text-sm">
              <span aria-hidden>{highlight.emoji}</span>
              <span className="min-w-0 break-words">{highlight.text}</span>
            </li>
          ))}
        </ul>
      </ReportSection>
    </div>
  );
}
