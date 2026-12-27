"use client";

import { useState, useMemo } from "react";
import { isToday } from "date-fns";
import { ArrowDownUp, Check, ChevronDown, Leaf } from "lucide-react";
import { ExpenseListItem } from "./expense-list-item";
import type { Expense } from "@/lib/expense-service";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

type SortKey = "createdAt_desc" | "createdAt_asc" | "amount_desc" | "amount_asc";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "createdAt_desc", label: "Newest first" },
  { key: "createdAt_asc", label: "Oldest first" },
  { key: "amount_desc", label: "Amount: high to low" },
  { key: "amount_asc", label: "Amount: low to high" },
];

function sortExpenses(expenses: Expense[], sortKey: SortKey): Expense[] {
  return [...expenses].sort((a, b) => {
    switch (sortKey) {
      case "createdAt_desc":
        return (
          (b.createdAt ?? b.date).getTime() - (a.createdAt ?? a.date).getTime()
        );
      case "createdAt_asc":
        return (
          (a.createdAt ?? a.date).getTime() - (b.createdAt ?? b.date).getTime()
        );
      case "amount_desc":
        return b.amount - a.amount;
      case "amount_asc":
        return a.amount - b.amount;
    }
  });
}

interface ExpenseListProps {
  expenses: Expense[];
  selectedDate: Date;
  isLoading: boolean;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

function ExpenseListSkeleton() {
  return (
    <div>
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex animate-pulse items-center gap-3 border-b py-4"
        >
          <div className="size-12 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-28 rounded bg-muted" />
            <div className="h-3 w-36 rounded bg-muted" />
          </div>
          <div className="h-4 w-14 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function ExpenseList({
  expenses,
  selectedDate,
  isLoading,
  onEdit,
  onDelete,
}: ExpenseListProps) {
  const [sortKey, setSortKey] = useState<SortKey>("createdAt_desc");

  const sortedExpenses = useMemo(
    () => sortExpenses(expenses, sortKey),
    [expenses, sortKey]
  );

  const currentSortLabel = SORT_OPTIONS.find((o) => o.key === sortKey)?.label;

  return (
    <section className="mt-4">
      <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="daily-display text-[1.6rem] leading-tight text-foreground">
            Expenses
          </h2>
          {!isLoading && <CountBadge count={expenses.length} />}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-10 gap-1.5 px-1 text-[13px] font-medium text-muted-foreground"
              >
                <ArrowDownUp />
                {currentSortLabel}
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[180px]">
              {SORT_OPTIONS.map((option) => (
                <DropdownMenuItem
                  key={option.key}
                  onClick={() => setSortKey(option.key)}
                  className="flex items-center justify-between gap-3"
                >
                  {option.label}
                  {sortKey === option.key && (
                    <Check className="h-3.5 w-3.5 text-primary" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {!isLoading && expenses.length > 0 && (
        <p className="mb-2 text-xs text-muted-foreground md:hidden">
          Swipe left to edit or delete
        </p>
      )}

      <div data-day-motion>
        {isLoading ? (
          <ExpenseListSkeleton />
        ) : expenses.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center text-muted-foreground">
            <Leaf className="size-8" aria-hidden />
            <p className="daily-display mt-3 text-lg text-foreground">
              No expenses yet
            </p>
            <p className="mt-1 max-w-xs text-sm">
              {isToday(selectedDate)
                ? "Tap Add to record your first transaction for today."
                : "No transactions were recorded on this day."}
            </p>
          </div>
        ) : (
          <div>
            {sortedExpenses.map((expense, index) => (
              <ExpenseListItem
                key={expense.id}
                expense={expense}
                index={index}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <span className="min-w-7 rounded-[9px] bg-muted px-2 py-0.5 text-center text-sm font-bold text-muted-foreground">
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">
        {count} transaction{count === 1 ? "" : "s"}
      </span>
    </span>
  );
}
