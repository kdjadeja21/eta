"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { cn } from "@/lib/utils";
import {
  EMPTY_FILTERS,
  FACETS,
  facetLabel,
  groupTotals,
  type FacetKey,
  type Filters,
} from "./dashboard-data";

interface FilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expenses: OptimisticExpense[];
  filters: Filters;
  onApply: (filters: Filters) => void;
}

export function FilterDialog({
  open,
  onOpenChange,
  ...form
}: FilterDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Filter transactions</DialogTitle>
          <DialogDescription>
            Choose any number of values in each group.
          </DialogDescription>
        </DialogHeader>
        <FilterForm {...form} />
      </DialogContent>
    </Dialog>
  );
}

function FilterForm({
  expenses,
  filters,
  onApply,
}: Pick<FilterDialogProps, "expenses" | "filters" | "onApply">) {
  const [draft, setDraft] = useState(filters);

  const toggle = (key: FacetKey, value: string) => {
    setDraft((current) => {
      const selected = current.facets[key] ?? [];
      return {
        ...current,
        facets: {
          ...current.facets,
          [key]: selected.includes(value)
            ? selected.filter((item) => item !== value)
            : [...selected, value],
        },
      };
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onApply(draft);
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-4">
      <div className="min-h-0 space-y-4 overflow-y-auto p-1">
        {FACETS.map(({ key, label }) => {
          const values = groupTotals(expenses, key).map(([value]) => value);
          if (values.length === 0) return null;
          return (
            <fieldset key={key}>
              <legend className="mb-2 text-sm font-medium">{label}</legend>
              <div className="flex flex-wrap gap-2">
                {values.map((value) => {
                  const isOn = draft.facets[key]?.includes(value) ?? false;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={isOn}
                      onClick={() => toggle(key, value)}
                      className={cn(
                        "min-h-9 cursor-pointer rounded-full border px-3 text-sm break-all",
                        isOn
                          ? "border-primary bg-primary font-medium text-primary-foreground"
                          : "hover:bg-muted",
                      )}
                    >
                      {facetLabel(key, value)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Amount range</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["min", "max"] as const).map((bound) => (
              <Input
                key={bound}
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                aria-label={bound === "min" ? "Minimum amount" : "Maximum amount"}
                placeholder={bound === "min" ? "Min" : "Max"}
                value={draft[bound]}
                onChange={(event) =>
                  setDraft({ ...draft, [bound]: event.target.value })
                }
              />
            ))}
          </div>
        </fieldset>
      </div>
      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          className="cursor-pointer"
          onClick={() => onApply(EMPTY_FILTERS)}
        >
          Clear all
        </Button>
        <Button type="submit" className="cursor-pointer">
          Apply filters
        </Button>
      </div>
    </form>
  );
}
