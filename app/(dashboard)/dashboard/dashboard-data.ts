import {
  addDays,
  differenceInCalendarDays,
  endOfDay,
  format,
  isSameDay,
  isSameMonth,
  isSameYear,
  isThisYear,
  min,
  max,
} from "date-fns";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { ExpenseType, formatExpenseType } from "@/lib/types";

export type FacetKey =
  | "type"
  | "category"
  | "subcategory"
  | "paidBy"
  | "tags";

export const FACETS: { key: FacetKey; label: string }[] = [
  { key: "type", label: "Type" },
  { key: "category", label: "Category" },
  { key: "subcategory", label: "Sub category" },
  { key: "paidBy", label: "Payment method" },
  { key: "tags", label: "Tags" },
];

export interface Filters {
  facets: Partial<Record<FacetKey, string[]>>;
  min: string;
  max: string;
}

export const EMPTY_FILTERS: Filters = { facets: {}, min: "", max: "" };

export type SortKey =
  | "date"
  | "description"
  | "category"
  | "paidBy"
  | "type"
  | "amount";

export interface Sort {
  key: SortKey;
  ascending: boolean;
}

export function expenseTitle(expense: OptimisticExpense) {
  return (
    expense.description?.trim() ||
    expense.subcategory ||
    expense.category ||
    "Expense"
  );
}

export function facetValues(
  expense: OptimisticExpense,
  key: FacetKey,
): string[] {
  switch (key) {
    case "tags":
      return (expense.tags ?? []).filter(Boolean);
    case "type":
      return [expense.type];
    case "category":
    case "subcategory":
      return [expense[key] || "Uncategorised"];
    case "paidBy":
      return [expense.paidBy || "Unknown"];
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

export function facetLabel(key: FacetKey, value: string) {
  return key === "type" ? formatExpenseType(value as ExpenseType) : value;
}

export function sumAmounts(expenses: OptimisticExpense[]) {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

/** Totals per facet value, largest first. */
export function groupTotals(
  expenses: OptimisticExpense[],
  key: FacetKey,
): [string, number][] {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    for (const value of facetValues(expense, key)) {
      totals.set(value, (totals.get(value) ?? 0) + expense.amount);
    }
  }
  return [...totals].sort((a, b) => b[1] - a[1]);
}

export function countActiveFilters(filters: Filters) {
  const facets = Object.values(filters.facets).filter(
    (values) => values.length > 0,
  ).length;
  return facets + (filters.min || filters.max ? 1 : 0);
}

const AMOUNT_QUERY = /^-?[\d.,\s₹$€£]+$/;

/** Normalize an amount-like search query by stripping currency symbols, spaces, and commas. */
function normalizeAmountQuery(needle: string) {
  if (!/\d/.test(needle) || !AMOUNT_QUERY.test(needle)) return null;
  const normalized = needle.replace(/[₹$€£,\s]/g, "");
  if ((normalized.match(/\./g) ?? []).length > 1) return null;
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(normalized)) return null;
  return normalized;
}

function amountMatchesQuery(amount: number, normalized: string) {
  const value = normalized.startsWith("-") ? amount : Math.abs(amount);
  return (
    String(value).startsWith(normalized) ||
    value.toFixed(2).startsWith(normalized)
  );
}

export function filterExpenses(
  expenses: OptimisticExpense[],
  filters: Filters,
  query = "",
) {
  const needle = query.trim().toLowerCase();
  const amountQuery = normalizeAmountQuery(needle);
  const low = filters.min === "" ? -Infinity : Number(filters.min);
  const high = filters.max === "" ? Infinity : Number(filters.max);

  return expenses.filter((expense) => {
    if (expense.amount < low || expense.amount > high) return false;

    const matchesFacets = FACETS.every(({ key }) => {
      const selected = filters.facets[key];
      if (!selected?.length) return true;
      return facetValues(expense, key).some((value) =>
        selected.includes(value),
      );
    });
    if (!matchesFacets) return false;
    if (!needle) return true;

    const matchesText = [
      expense.description,
      expense.category,
      expense.subcategory,
      expense.paidBy,
      formatExpenseType(expense.type),
      ...(expense.tags ?? []),
      format(expense.date, "d MMM yyyy yyyy-MM-dd"),
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle);

    return (
      matchesText ||
      (amountQuery !== null && amountMatchesQuery(expense.amount, amountQuery))
    );
  });
}

export function sortExpenses(
  expenses: OptimisticExpense[],
  { key, ascending }: Sort,
) {
  const compare = (a: OptimisticExpense, b: OptimisticExpense) => {
    switch (key) {
      case "date":
        return a.date.getTime() - b.date.getTime();
      case "amount":
        return a.amount - b.amount;
      case "description":
        return expenseTitle(a).localeCompare(expenseTitle(b));
      case "category":
      case "paidBy":
      case "type":
        return String(a[key] ?? "").localeCompare(String(b[key] ?? ""));
      default: {
        const exhaustive: never = key;
        return exhaustive;
      }
    }
  };
  return [...expenses].sort((a, b) =>
    ascending ? compare(a, b) : compare(b, a),
  );
}

export function periodLabel(from: Date, to: Date) {
  if (isSameDay(from, to)) return format(from, "d MMMM yyyy");

  const withYear = !isSameYear(from, to) || !isThisYear(to);
  if (isSameMonth(from, to)) {
    return `${format(from, "d")}–${format(to, withYear ? "d MMMM yyyy" : "d MMMM")}`;
  }
  const pattern = withYear ? "d MMM yy" : "d MMM";
  return `${format(from, pattern)} – ${format(to, pattern)}`;
}

/**
 * The last day that stats and the chart should cover. Days that have not
 * happened yet are left out unless an expense is already dated there.
 */
export function periodEnd(
  expenses: OptimisticExpense[],
  from: Date,
  to: Date,
) {
  const elapsed = min([to, endOfDay(new Date())]);
  return max([from, elapsed, ...expenses.map((expense) => expense.date)]);
}

export interface Bucket {
  start: Date;
  end: Date;
  amount: number;
}

const MAX_POINTS = 62;

/** Daily totals, merged into equal multi-day buckets for long periods. */
export function buildSeries(
  expenses: OptimisticExpense[],
  from: Date,
  to: Date,
): { size: number; buckets: Bucket[] } {
  const days = differenceInCalendarDays(to, from) + 1;
  const size = Math.max(1, Math.ceil(days / MAX_POINTS));
  const buckets: Bucket[] = [];
  for (let i = 0; i < days; i += size) {
    buckets.push({
      start: addDays(from, i),
      end: addDays(from, Math.min(days - 1, i + size - 1)),
      amount: 0,
    });
  }
  for (const expense of expenses) {
    const index = Math.floor(
      differenceInCalendarDays(expense.date, from) / size,
    );
    if (buckets[index]) buckets[index].amount += expense.amount;
  }
  return { size, buckets };
}
