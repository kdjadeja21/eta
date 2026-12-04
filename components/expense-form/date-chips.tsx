"use client";

import { useState } from "react";
import { isSameDay, subDays } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { formatDate } from "@/lib/utils";
import { Chip } from "./chip";
import { getSheetHeightCap, useVisualViewportHeight } from "./use-visual-viewport-height";

interface DateChipsProps {
  value: Date;
  onChange: (value: Date) => void;
}

export function DateChips({ value, onChange }: DateChipsProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const viewportHeight = useVisualViewportHeight(pickerOpen);
  const heightCap = getSheetHeightCap(viewportHeight, 90);
  const today = new Date();
  const yesterday = subDays(today, 1);
  const isToday = isSameDay(value, today);
  const isYesterday = isSameDay(value, yesterday);
  const isCustom = !isToday && !isYesterday;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Chip selected={isToday} onClick={() => onChange(new Date())}>
          Today
        </Chip>
        <Chip selected={isYesterday} onClick={() => onChange(subDays(new Date(), 1))}>
          Yesterday
        </Chip>
        <Chip selected={isCustom} onClick={() => setPickerOpen(true)}>
          <CalendarIcon className="size-4" />
          {isCustom ? formatDate(value, "MMM dd, yyyy") : "Pick"}
        </Chip>
      </div>

      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent
          side="bottom"
          style={{ maxHeight: heightCap }}
          className="gap-0 overflow-y-auto p-0 pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader className="px-5 pb-0 pt-5">
            <SheetTitle>Pick a date</SheetTitle>
            <SheetDescription className="sr-only">
              Choose the date of the expense.
            </SheetDescription>
          </SheetHeader>
          <div className="px-2 pb-4">
            <Calendar
              value={value}
              disableFutureDates
              onChange={(next) => {
                if (next instanceof Date) {
                  onChange(next);
                  setPickerOpen(false);
                }
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
