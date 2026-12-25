"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  ArrowDownUp,
  Check,
  ChevronDown,
  Leaf,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getCategoryIcon } from "@/lib/category-icons";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { Expense } from "@/lib/expense-service";
import { PendingSyncBadge } from "@/components/pending-sync-icon";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { getExpenseTypeBadge } from "@/lib/expense-type-styles";
import { formatExpenseType } from "@/lib/types";
import { cn } from "@/lib/utils";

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
        return (b.createdAt ?? b.date).getTime() - (a.createdAt ?? a.date).getTime();
      case "createdAt_asc":
        return (a.createdAt ?? a.date).getTime() - (b.createdAt ?? b.date).getTime();
      case "amount_desc":
        return b.amount - a.amount;
      case "amount_asc":
        return a.amount - b.amount;
      default: {
        const exhaustive: never = sortKey;
        return exhaustive;
      }
    }
  });
}

interface DailyDesktopLedgerProps {
  expenses: Expense[];
  isLoading: boolean;
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export function DailyDesktopLedger({
  expenses,
  isLoading,
  onAdd,
  onEdit,
  onDelete,
}: DailyDesktopLedgerProps) {
  const [sortKey, setSortKey] = useState<SortKey>("createdAt_desc");
  const sortedExpenses = useMemo(
    () => sortExpenses(expenses, sortKey),
    [expenses, sortKey],
  );
  const currentSortLabel = SORT_OPTIONS.find((option) => option.key === sortKey)?.label;

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="daily-display text-3xl">Expenses</h2>
          {!isLoading && (
            <span className="min-w-7 rounded-[9px] bg-muted px-2 py-0.5 text-center text-sm font-bold text-muted-foreground">
              <span aria-hidden="true">{expenses.length}</span>
              <span className="sr-only">
                {expenses.length} transaction{expenses.length === 1 ? "" : "s"}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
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
                  {sortKey === option.key && <Check className="size-3.5 text-primary" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            type="button"
            onClick={onAdd}
            className="h-11 rounded-full px-5 font-bold"
          >
            <Plus />
            Add expense
          </Button>
        </div>
      </div>

      <div data-day-motion>
        {isLoading ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-20 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : expenses.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center text-muted-foreground">
            <Leaf className="size-8" aria-hidden />
            <p className="daily-display mt-3 text-lg text-foreground">
              Nothing recorded
            </p>
            <p className="mt-1 max-w-xs text-sm">
              Add an expense to start this day’s record.
            </p>
          </div>
        ) : (
          <ul className="mt-3 divide-y border-b">
            {sortedExpenses.map((expense) => (
              <LedgerRow
                key={expense.id}
                expense={expense}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function LedgerRow({
  expense,
  onEdit,
  onDelete,
}: {
  expense: OptimisticExpense;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}) {
  const formatCurrency = useFormattedCurrency();
  const { icon: Icon, bg, color } = getCategoryIcon(expense.category);
  const title =
    expense.description?.trim() || expense.subcategory || expense.category;
  const meta = [expense.category, expense.subcategory, expense.paidBy]
    .filter((part, index, parts) => Boolean(part) && parts.indexOf(part) === index)
    .join(" · ");

  return (
    <li className="flex items-center gap-4 py-4">
      <span className="relative shrink-0">
        <span
          className={cn(
            "flex size-14 items-center justify-center rounded-full daily-art",
            bg,
          )}
        >
          <Icon className={cn("size-6", color)} />
        </span>
        {expense.pending ? <PendingSyncBadge /> : null}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[17px] font-bold tracking-tight">{title}</p>
          <span
            className={cn(
              "shrink-0 rounded-md px-2 py-0.5 text-xs font-bold",
              getExpenseTypeBadge(expense.type),
            )}
          >
            {formatExpenseType(expense.type)}
          </span>
        </div>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          <time>{format(expense.date, "h:mm a")}</time>
          {meta && ` · ${meta}`}
        </p>
      </div>
      <p className="daily-numeric shrink-0 text-lg">
        {formatCurrency(expense.amount)}
      </p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground"
            aria-label="Expense options"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem
            disabled={expense.pending}
            onClick={() => onEdit(expense)}
            className="cursor-pointer gap-2"
          >
            <Pencil />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={expense.pending}
            onClick={() => onDelete(expense)}
            className="cursor-pointer gap-2 text-destructive focus:text-destructive"
          >
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
