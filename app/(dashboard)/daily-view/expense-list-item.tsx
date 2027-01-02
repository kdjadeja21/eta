"use client";

import { format } from "date-fns";
import { PendingSyncBadge } from "@/components/pending-sync-icon";
import { SwipeRow } from "@/components/swipe-row-actions";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { cn } from "@/lib/utils";
import { getCategoryIcon } from "@/lib/category-icons";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { getExpenseTypeBadge } from "@/lib/expense-type-styles";
import { formatExpenseType } from "@/lib/types";

interface ExpenseListItemProps {
  expense: OptimisticExpense;
  index: number;
  onEdit: (expense: OptimisticExpense) => void;
  onDelete: (expense: OptimisticExpense) => void;
}

export function ExpenseListItem({
  expense,
  index,
  onEdit,
  onDelete,
}: ExpenseListItemProps) {
  const formatCurrency = useFormattedCurrency();
  const disabled = Boolean(expense.pending);
  const { icon: Icon, bg, color } = getCategoryIcon(expense.category);

  const title =
    expense.description?.trim() ||
    expense.subcategory ||
    expense.category;

  const detail =
    expense.subcategory && expense.subcategory !== title
      ? expense.subcategory
      : expense.category;

  const subtitle = [format(expense.date, "h:mm a"), detail]
    .filter(Boolean)
    .join(" · ");

  return (
    <SwipeRow
      name={title}
      actions={[
        { tone: "edit", onSelect: () => onEdit(expense) },
        { tone: "delete", onSelect: () => onDelete(expense) },
      ]}
      disabled={disabled}
      hint={index === 0}
      leading="60px"
      className="border-b animate-in fade-in slide-in-from-bottom-1 fill-mode-both"
      style={{ animationDelay: `${index * 40}ms`, animationDuration: "300ms" }}
    >
      <article
          className="flex items-center gap-3 py-4"
          tabIndex={disabled ? undefined : 0}
          data-swipe-trigger
          aria-keyshortcuts="ArrowLeft"
          aria-description="Swipe left or press the left arrow for Edit and Delete"
        >
        <div className="relative shrink-0" data-swipe-art>
          <div
            className={cn(
              "flex size-12 items-center justify-center rounded-full daily-art",
              bg
            )}
          >
            <Icon className={cn("size-5", color)} />
          </div>
          {expense.pending ? <PendingSyncBadge /> : null}
        </div>

        <div className="relative min-w-0 flex-1" data-swipe-label>
          <div className="flex items-center gap-1.5">
            <p
              className="truncate text-base leading-tight font-bold tracking-tight text-foreground"
              data-swipe-title
            >
              {title}
            </p>
            <span
              data-swipe-tag
              className={cn(
                "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                getExpenseTypeBadge(expense.type)
              )}
            >
              {formatExpenseType(expense.type)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground sm:text-sm">
            {subtitle}
          </p>
        </div>

        <p
          className="daily-numeric relative shrink-0 text-base text-foreground"
          data-swipe-price
        >
          {formatCurrency(expense.amount)}
        </p>
      </article>
    </SwipeRow>
  );
}
