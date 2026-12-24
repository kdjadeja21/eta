"use client";

import { useState, type FormEvent } from "react";
import {
  endOfMonth,
  endOfYear,
  format,
  isSameDay,
  parse,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DateRangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  from: Date;
  to: Date;
  onApply: (from: Date, to: Date) => void;
}

export function DateRangeDialog({
  open,
  onOpenChange,
  ...form
}: DateRangeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Date range</DialogTitle>
          <DialogDescription>
            Pick a preset or choose your own dates.
          </DialogDescription>
        </DialogHeader>
        <DateRangeForm {...form} />
      </DialogContent>
    </Dialog>
  );
}

function presets(today: Date) {
  const lastMonth = subMonths(today, 1);
  const lastYear = subYears(today, 1);
  return [
    { label: "This month", from: startOfMonth(today), to: today },
    { label: "Last month", from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) },
    { label: "Last 7 days", from: subDays(today, 6), to: today },
    { label: "Last 30 days", from: subDays(today, 29), to: today },
    { label: "This year", from: startOfYear(today), to: endOfYear(today) },
    { label: "Last year", from: startOfYear(lastYear), to: endOfYear(lastYear) },
  ];
}

function toInputValue(date: Date) {
  return format(date, "yyyy-MM-dd");
}

function fromInputValue(value: string) {
  return parse(value, "yyyy-MM-dd", new Date());
}

function DateRangeForm({
  from,
  to,
  onApply,
}: Pick<DateRangeDialogProps, "from" | "to" | "onApply">) {
  const [start, setStart] = useState(() => toInputValue(from));
  const [end, setEnd] = useState(() => toInputValue(to));
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!start || !end || start > end) {
      setError("Choose a start date on or before the end date.");
      return;
    }
    onApply(fromInputValue(start), fromInputValue(end));
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid grid-cols-2 gap-2">
        {presets(new Date()).map((preset) => {
          const isActive =
            isSameDay(preset.from, from) && isSameDay(preset.to, to);
          return (
            <Button
              key={preset.label}
              type="button"
              variant={isActive ? "default" : "outline"}
              aria-pressed={isActive}
              className="cursor-pointer"
              onClick={() => onApply(preset.from, preset.to)}
            >
              {preset.label}
            </Button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="range-from">From</Label>
          <Input
            id="range-from"
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="range-to">To</Label>
          <Input
            id="range-to"
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="cursor-pointer">
        Apply range
      </Button>
    </form>
  );
}
