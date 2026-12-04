"use client";

import { cn } from "@/lib/utils";
import { ExpenseType, formatExpenseType } from "@/lib/types";

const TYPE_OPTIONS = [ExpenseType.Need, ExpenseType.Want, ExpenseType.NotSure];

interface TypeSegmentedProps {
  value: ExpenseType;
  onChange: (value: ExpenseType) => void;
}

export function TypeSegmented({ value, onChange }: TypeSegmentedProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Expense type"
      className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
    >
      {TYPE_OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            className={cn(
              "h-11 rounded-lg text-sm font-medium transition-all",
              selected
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            )}
          >
            {formatExpenseType(option)}
          </button>
        );
      })}
    </div>
  );
}
