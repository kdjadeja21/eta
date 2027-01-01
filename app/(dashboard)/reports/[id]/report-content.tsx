"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lightbulb, Loader2, Trash2 } from "lucide-react";
import { useAmountPrivacy } from "@/components/amount-privacy";
import { PageHero } from "@/components/sky/page-hero";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { expenseService } from "@/lib/expense-service";
import { reportService, type Report } from "@/lib/report-service";
import { getServerMonthDateRange } from "@/lib/report-month-utils";
import {
  buildDayGrid,
  needsWantsVerdict,
  compareReports,
  weekdayBreakdown,
  isReportOutdated,
} from "@/lib/report-insights";
import { ReportHero } from "./report-hero";
import { ReportColumns, ReportSection } from "./report-section";
import { InsightHighlights } from "./insight-highlights";
import { SpendingCalendar } from "./spending-calendar";
import { NeedsWantsGauge } from "./needs-wants-gauge";
import { CategoryBreakdownChart } from "./category-breakdown";
import { ComparisonSection } from "./comparison-section";
import { DownloadPdfButton } from "./download-pdf-button";
import { FixedVsNewSection } from "./fixed-vs-new-section";
import { DailyChart } from "./daily-chart";
import { WeekdayChart } from "./weekday-chart";
import { PaymentMethods } from "./payment-methods";

const HERO_BUTTON =
  "daily-step h-9 rounded-full font-bold hover:text-current hover:opacity-80";

interface ReportContentProps {
  reportId: string;
  userId: string;
}

export function ReportContent({ reportId, userId }: ReportContentProps) {
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [prevReport, setPrevReport] = useState<Report | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isOutdated, setIsOutdated] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenerateError, setRegenerateError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await reportService.getReport(reportId);
        if (!r || r.userId !== userId) {
          setError("Report not found.");
          return;
        }
        setReport(r);
        setError(null);

        // Best-effort load of previous month
        const [y, m] = r.month.split("-").map(Number);
        const prevDate = new Date(y, m - 2, 1);
        const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
        try {
          const prev = await reportService.getReportByMonth(userId, prevMonth);
          if (prev) setPrevReport(prev);
        } catch {
          // silently ignore — previous report is optional
        }
      } catch {
        setError("Failed to load report.");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [reportId, userId]);

  useEffect(() => {
    if (!report) {
      setIsOutdated(false);
      return;
    }

    let cancelled = false;
    const check = async () => {
      try {
        const { monthStart, monthEnd } = getServerMonthDateRange(
          report.month,
          reportMonthTimezoneOffset(report.month),
        );
        const expenses = await expenseService.getExpenses(
          userId,
          monthStart,
          monthEnd,
        );
        if (!cancelled) setIsOutdated(isReportOutdated(report, expenses));
      } catch {
        if (!cancelled) setIsOutdated(false);
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [report, userId]);

  const loaded = !isLoading && !error ? report : null;
  // Derive everything client-side — no extra Firestore calls
  const comparison =
    loaded && prevReport ? compareReports(loaded, prevReport) : null;

  const handleDelete = async () => {
    if (!report) return;
    setIsDeleting(true);
    try {
      await reportService.deleteReport(report.id);
      router.push("/reports");
    } catch {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const handleRegenerate = async () => {
    if (!report || isRegenerating) return;
    setIsRegenerating(true);
    setRegenerateError(null);
    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: report.month,
          timezoneOffset: reportMonthTimezoneOffset(report.month),
          regenerate: true,
        }),
      });
      if (!res.ok) {
        let message = "Failed to regenerate report";
        try {
          const data = await res.json();
          message = data.error ?? message;
        } catch {}
        throw new Error(message);
      }

      const data = (await res.json()) as { reportId?: string };
      const nextId = data.reportId ?? report.id;
      if (nextId !== report.id) {
        router.push(`/reports/${nextId}`);
        return;
      }

      const refreshed = await reportService.getReport(nextId);
      if (!refreshed || refreshed.userId !== userId) {
        throw new Error("Failed to load the regenerated report");
      }
      setReport(refreshed);
    } catch (err) {
      setRegenerateError(
        err instanceof Error ? err.message : "Failed to regenerate report",
      );
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <>
      <PageHero>
        <div className="mb-3 flex items-center gap-2">
          <Button asChild variant="ghost" className={`${HERO_BUTTON} mr-auto`}>
            <Link href="/reports">
              <ArrowLeft className="size-4" aria-hidden />
              <span className="max-[359px]:sr-only">All reports</span>
            </Link>
          </Button>
          {loaded && (
            <>
              <DownloadPdfButton
                report={loaded}
                prevReport={prevReport}
                className={HERO_BUTTON}
              />
              <Button
                variant="ghost"
                onClick={() => setShowDeleteDialog(true)}
                aria-label="Delete report"
                className={`${HERO_BUTTON} cursor-pointer`}
              >
                <Trash2 className="size-4" aria-hidden />
                <span className="max-sm:hidden">Delete</span>
              </Button>
            </>
          )}
        </div>
        {loaded ? (
          <ReportHero report={loaded} comparison={comparison} />
        ) : isLoading ? (
          <div className="space-y-3" aria-label="Loading report">
            <div className="h-10 w-48 animate-pulse rounded-2xl bg-current/10" />
            <div className="h-16 w-64 animate-pulse rounded-2xl bg-current/10" />
            <div className="h-6 w-56 animate-pulse rounded-2xl bg-current/10" />
          </div>
        ) : (
          <h1 className="daily-display text-3xl md:text-5xl">
            {error ?? "Report not found."}
          </h1>
        )}
      </PageHero>

      {isLoading && (
        <div className="daily-wrap space-y-4 py-6">
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          <div className="h-64 animate-pulse rounded-2xl bg-muted" />
        </div>
      )}

      {loaded && isOutdated && (
        <OutdatedReportNotice
          isRegenerating={isRegenerating}
          error={regenerateError}
          onRegenerate={handleRegenerate}
        />
      )}

      {loaded && (
        <ReportBody
          report={loaded}
          prevReport={prevReport}
          comparison={comparison}
          userId={userId}
        />
      )}

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this report?</AlertDialogTitle>
            <AlertDialogDescription>
              The{" "}
              <span className="font-semibold text-foreground">
                {report?.monthLabel}
              </span>{" "}
              report will be permanently deleted. This cannot be undone — but
              you can regenerate it at any time from the Reports page.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="cursor-pointer bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting…" : "Delete Report"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function AiInsights({ text }: { text: string }) {
  const { isHidden } = useAmountPrivacy();
  const display = isHidden
    ? text.replace(/(?:₹|\$|€|£|Rs\.?\s?)\s*[\d,]+(?:\.\d+)?/gi, "••••")
    : text;

  return <p className="max-w-3xl leading-relaxed">{display}</p>;
}

function reportMonthTimezoneOffset(month: string): number {
  const [year, monthNum] = month.split("-").map(Number);
  return new Date(year, monthNum - 1, 15).getTimezoneOffset();
}

function OutdatedReportNotice({
  isRegenerating,
  error,
  onRegenerate,
}: {
  isRegenerating: boolean;
  error: string | null;
  onRegenerate: () => void;
}) {
  return (
    <div className="daily-wrap pt-4">
      <div className="flex flex-col gap-3 rounded-2xl bg-muted p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed">
          Your expenses for this month have changed since this report was
          generated. Regenerate it to see the latest numbers.
        </p>
        <Button
          onClick={onRegenerate}
          disabled={isRegenerating}
          className="h-11 shrink-0 cursor-pointer rounded-full px-6 font-bold [text-shadow:none]"
        >
          {isRegenerating ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Regenerating…
            </>
          ) : (
            "Regenerate"
          )}
        </Button>
      </div>
      {error && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function ReportBody({
  report,
  prevReport,
  comparison,
  userId,
}: {
  report: Report;
  prevReport: Report | null;
  comparison: ReturnType<typeof compareReports> | null;
  userId: string;
}) {
  const { summary } = report;

  return (
    <div className="daily-wrap pb-6 md:pb-16">
      <InsightHighlights summary={summary} month={report.month} />
      <FixedVsNewSection
        key={report.generatedAt.getTime()}
        userId={userId}
        reportMonth={report.month}
      />
      <ReportColumns>
        <SpendingCalendar cells={buildDayGrid(report.month, summary.dailyTotals)} />
        <NeedsWantsGauge
          byType={summary.byType}
          verdict={needsWantsVerdict(summary.byType)}
        />
      </ReportColumns>
      <DailyChart dailyTotals={summary.dailyTotals} />
      <CategoryBreakdownChart categories={summary.byCategory} />
      <ReportColumns>
        <WeekdayChart weekdays={weekdayBreakdown(summary.dailyTotals)} />
        <PaymentMethods summary={summary} />
      </ReportColumns>

      {report.aiInsights && (
        <div className="border-b">
          <ReportSection
            title="AI insights"
            action={<Lightbulb className="size-6 text-primary" aria-hidden />}
          >
            <AiInsights text={report.aiInsights} />
          </ReportSection>
        </div>
      )}

      {comparison && prevReport && (
        <ComparisonSection
          comparison={comparison}
          currentReport={report}
          previousReport={prevReport}
        />
      )}
    </div>
  );
}
