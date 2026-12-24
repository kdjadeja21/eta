"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowRight,
  Calendar,
  FileBarChart2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PageHero } from "@/components/sky/page-hero";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { reportService, type Report } from "@/lib/report-service";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { buildReportMonthOptions } from "@/lib/report-month-utils";
import { GenerateReportProgress } from "./generate-report-progress";

interface ReportsContentProps {
  userId: string;
}

export function ReportsContent({ userId }: ReportsContentProps) {
  const formatCurrency = useFormattedCurrency();
  const monthOptions = buildReportMonthOptions();
  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0].value);
  const [pastReports, setPastReports] = useState<Report[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Report | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setIsLoadingReports(true);
      try {
        const reports = await reportService.listReports(userId);
        setPastReports(reports);
      } finally {
        setIsLoadingReports(false);
      }
    };
    load();
  }, [userId]);

  const handleGenerate = () => {
    setIsGenerating(true);
  };

  const handleGenerationDone = (reportId: string) => {
    setIsGenerating(false);
    window.location.href = `/reports/${reportId}`;
  };

  const handleGenerationError = () => {
    setIsGenerating(false);
  };

  const alreadyGenerated = pastReports.find((r) => r.month === selectedMonth);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await reportService.deleteReport(deleteTarget.id);
      setPastReports((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <>
      {isGenerating && (
        <GenerateReportProgress
          month={selectedMonth}
          onDone={handleGenerationDone}
          onError={handleGenerationError}
        />
      )}

      <PageHero>
        <h1 className="daily-display text-4xl md:text-6xl">Monthly reports</h1>
        <p className="mt-1 text-sm md:text-base">
          AI-powered insights into your monthly spending
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger
              aria-label="Report month"
              className="daily-step w-52 cursor-pointer rounded-full border-transparent font-bold shadow-none data-[size=default]:h-11"
            >
              <Calendar className="size-4 text-current" aria-hidden />
              <SelectValue placeholder="Select month" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {alreadyGenerated ? (
            <Button
              asChild
              className="h-11 rounded-full px-6 font-bold [text-shadow:none]"
            >
              <Link href={`/reports/${alreadyGenerated.id}`}>
                View report
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          ) : (
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="h-11 cursor-pointer rounded-full px-6 font-bold [text-shadow:none]"
            >
              <Sparkles className="size-4" aria-hidden />
              Generate report
            </Button>
          )}
        </div>
        {alreadyGenerated && (
          <p className="mt-2 text-[13px]">
            Generated on{" "}
            {format(alreadyGenerated.generatedAt, "MMM dd, yyyy 'at' h:mm a")}
          </p>
        )}
      </PageHero>

      <div className="daily-wrap pt-4 pb-6 md:pt-8 md:pb-16">
        <div className="flex flex-col gap-1 border-b pb-3 md:flex-row md:items-end md:justify-between md:gap-8">
          <h2 className="daily-display shrink-0 text-2xl md:text-3xl">
            Previous reports
          </h2>
          <p className="max-w-xl text-[13px] text-muted-foreground md:text-right">
            Expenses without a category are classified by AI when a report is
            generated. Reports are cached, so the same month opens instantly.
          </p>
        </div>

        {isLoadingReports ? (
          <div className="divide-y" aria-label="Loading reports">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="py-4">
                <div className="h-10 animate-pulse rounded-xl bg-muted" />
              </div>
            ))}
          </div>
        ) : pastReports.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center text-muted-foreground">
            <FileBarChart2 className="size-8" aria-hidden />
            <p className="font-bold text-foreground">No reports yet</p>
            <p className="text-sm">
              Generate your first report above to get AI-powered spending
              insights.
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {pastReports.map((report) => {
              const top = report.summary.topCategories?.[0];
              const count = report.summary.transactionCount;

              return (
                <li key={report.id} className="group flex items-center gap-1">
                  <Link
                    href={`/reports/${report.id}`}
                    className="flex min-w-0 flex-1 items-center justify-between gap-4 py-4 transition-colors hover:text-primary"
                  >
                    <span className="min-w-0">
                      <span className="daily-display block text-lg md:text-xl">
                        {report.monthLabel}
                      </span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {top
                          ? `Top: ${top.category} (${formatCurrency(top.amount)})`
                          : `Generated ${format(report.generatedAt, "MMM dd, yyyy")}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="daily-numeric block text-lg md:text-xl">
                        {formatCurrency(report.summary.totalSpent)}
                      </span>
                      <span className="block text-[13px] text-muted-foreground">
                        {count} transaction{count === 1 ? "" : "s"}
                      </span>
                    </span>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(report)}
                    aria-label={`Delete ${report.monthLabel} report`}
                    className="cursor-pointer rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Report</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.monthLabel}
              </span>{" "}
              report? This cannot be undone. You can always regenerate it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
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
