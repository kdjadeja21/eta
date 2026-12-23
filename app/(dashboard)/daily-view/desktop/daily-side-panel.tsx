"use client";

import { Wallet } from "lucide-react";
import { getCategoryIcon } from "@/lib/category-icons";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { Expense } from "@/lib/expense-service";
import { ExpenseType, formatExpenseType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { summarizeDay } from "./summarize-day";
import { WeeklyFastDayMessage } from "../weekly-fast-day-message";

interface DailySidePanelProps {
  expenses: Expense[];
  totalSpent: number;
  weeklyFastDayCount: number;
  isLoading: boolean;
}

export function DailySidePanel({
  expenses,
  totalSpent,
  weeklyFastDayCount,
  isLoading,
}: DailySidePanelProps) {
  const formatCurrency = useFormattedCurrency();
  const { categories, paymentMethods, types } = summarizeDay(expenses);
  const showPaymentMethods = categories.length === 0 && paymentMethods.length > 0;

  return (
    <aside className="hidden rounded-[20px] border p-6 md:block">
      <WeeklyFastDayMessage count={weeklyFastDayCount} isLoading={isLoading} />

      <TypeMix
        types={types}
        totalSpent={totalSpent}
        isLoading={isLoading}
        formatCurrency={formatCurrency}
      />

      <div className="mt-7">
        <h3 className="daily-display text-lg">
          {showPaymentMethods ? "Payment methods" : "Categories"}
        </h3>
        {isLoading ? (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-8 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : showPaymentMethods ? (
          <BreakdownList
            rows={paymentMethods.map(({ method, amount }) => ({
              key: method,
              label: method,
              amount,
            }))}
            totalSpent={totalSpent}
            formatCurrency={formatCurrency}
            icon="payment"
          />
        ) : categories.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No spending recorded for this day.
          </p>
        ) : (
          <BreakdownList
            rows={categories.map(({ category, amount }) => ({
              key: category,
              label: category,
              amount,
            }))}
            totalSpent={totalSpent}
            formatCurrency={formatCurrency}
            icon="category"
          />
        )}
      </div>
    </aside>
  );
}

function BreakdownList({
  rows,
  totalSpent,
  formatCurrency,
  icon,
}: {
  rows: { key: string; label: string; amount: number }[];
  totalSpent: number;
  formatCurrency: (amount: number) => string;
  icon: "category" | "payment";
}) {
  return (
    <ul className="mt-3 divide-y divide-border/70">
      {rows.map((row) => {
        const share = totalSpent > 0 ? Math.round((row.amount / totalSpent) * 100) : 0;

        return (
          <li key={row.key} className="flex items-center gap-3 py-2.5">
            <BreakdownIcon kind={icon} label={row.label} />
            <span className="min-w-0 flex-1 truncate text-sm">{row.label}</span>
            <span className="text-xs tabular-nums text-muted-foreground">{share}%</span>
            <span className="daily-numeric shrink-0 text-right text-sm">
              {formatCurrency(row.amount)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function BreakdownIcon({ kind, label }: { kind: "category" | "payment"; label: string }) {
  switch (kind) {
    case "category": {
      const { icon: Icon, bg, color } = getCategoryIcon(label);
      return (
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full dark:brightness-90", bg)}>
          <Icon className={cn("size-3.5", color)} />
        </span>
      );
    }
    case "payment":
      return <Wallet className="mx-1.5 size-4 shrink-0 text-muted-foreground" />;
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

function TypeMix({
  types,
  totalSpent,
  isLoading,
  formatCurrency,
}: {
  types: { type: ExpenseType; amount: number }[];
  totalSpent: number;
  isLoading: boolean;
  formatCurrency: (amount: number) => string;
}) {
  if (isLoading) {
    return <div className="mt-6 h-2 animate-pulse rounded-full bg-muted" />;
  }

  return (
    <div className="mt-6">
      <div className="flex h-2 overflow-hidden rounded-full bg-muted">
        {types.map((entry) => {
          const width = totalSpent > 0 ? (entry.amount / totalSpent) * 100 : 0;
          if (width <= 0) return null;
          return (
            <div
              key={entry.type}
              className={typeBarClass(entry.type)}
              style={{ width: `${width}%` }}
            />
          );
        })}
      </div>
      <ul className="mt-3 space-y-1.5">
        {types.map((entry) => (
          <li key={entry.type} className="flex items-center gap-2 text-sm">
            <span className={cn("size-2 rounded-full", typeBarClass(entry.type))} />
            <span className="flex-1 text-muted-foreground">
              {formatExpenseType(entry.type)}
            </span>
            <span className="tabular-nums">{formatCurrency(entry.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function typeBarClass(type: ExpenseType): string {
  switch (type) {
    case ExpenseType.Need:
      return "bg-primary";
    case ExpenseType.Want:
      return "bg-[#df9b60]";
    case ExpenseType.NotSure:
      return "bg-[#7b9bcb]";
    default: {
      const exhaustive: never = type;
      return exhaustive;
    }
  }
}
