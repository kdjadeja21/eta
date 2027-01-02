"use client";

import Link from "next/link";
import { format } from "date-fns";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SwipeRow } from "@/components/swipe-row-actions";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { Report } from "@/lib/report-service";

interface ReportListItemProps {
  report: Report;
  index: number;
  onDelete: (report: Report) => void;
}

export function ReportListItem({ report, index, onDelete }: ReportListItemProps) {
  const formatCurrency = useFormattedCurrency();
  const top = report.summary.topCategories?.[0];
  const count = report.summary.transactionCount;
  const summary = (
    <>
      <span className="min-w-0" data-swipe-label>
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
    </>
  );

  return (
    <li>
      <SwipeRow
        name={`${report.monthLabel} report`}
        actions={[{ tone: "delete", onSelect: () => onDelete(report) }]}
        hint={index === 0}
        className="md:hidden"
      >
        <Link
          href={`/reports/${report.id}`}
          data-swipe-trigger
          aria-keyshortcuts="ArrowLeft"
          aria-description="Swipe left or press the left arrow for Delete"
          className="flex min-w-0 items-center justify-between gap-4 py-4 transition-colors hover:text-primary"
        >
          {summary}
        </Link>
      </SwipeRow>

      <div className="hidden items-center gap-1 md:flex">
        <Link
          href={`/reports/${report.id}`}
          className="flex min-w-0 flex-1 items-center justify-between gap-4 py-4 transition-colors hover:text-primary"
        >
          {summary}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0 text-muted-foreground"
              aria-label={`${report.monthLabel} report options`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem
              onClick={() => onDelete(report)}
              className="cursor-pointer gap-2 text-destructive focus:text-destructive"
            >
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
