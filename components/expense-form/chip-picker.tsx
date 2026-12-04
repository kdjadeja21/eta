"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, MoreHorizontal, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Chip } from "./chip";
import { getSheetHeightCap, useVisualViewportHeight } from "./use-visual-viewport-height";

interface ChipPickerProps {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  allowClear?: boolean;
  maxVisible?: number;
  variant?: "chips" | "dropdown";
  placeholder?: string;
  invalid?: boolean;
}

export function ChipPicker({
  label,
  value,
  options,
  onChange,
  allowClear = false,
  maxVisible = 4,
  variant = "chips",
  placeholder,
  invalid,
}: ChipPickerProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState("");
  const viewportHeight = useVisualViewportHeight(sheetOpen);
  const heightCap = getSheetHeightCap(viewportHeight, 80);

  const visible = useMemo(() => {
    const top = options.slice(0, maxVisible);
    if (value && !top.includes(value)) return [value, ...top.slice(0, maxVisible - 1)];
    return top;
  }, [options, value, maxVisible]);

  const trimmed = search.trim();
  const filtered = options.filter((option) =>
    option.toLowerCase().includes(trimmed.toLowerCase())
  );
  const canCreate =
    trimmed !== "" &&
    !options.some((option) => option.toLowerCase() === trimmed.toLowerCase());

  const select = (next: string) => {
    onChange(allowClear && next === value ? "" : next);
    setSheetOpen(false);
    setSearch("");
  };

  return (
    <>
      {variant === "dropdown" ? (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="listbox"
          aria-invalid={invalid}
          className={cn(
            "flex h-12 w-full items-center justify-between rounded-md border bg-transparent px-3 text-left text-base shadow-xs active:bg-accent/50 dark:bg-input/30",
            invalid ? "border-destructive" : "border-input"
          )}
        >
          <span className={cn(!value && "text-muted-foreground")}>
            {value || placeholder || `Select ${label.toLowerCase()}`}
          </span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </button>
      ) : (
        <div className="flex flex-wrap gap-2">
          {visible.map((option) => (
            <Chip
              key={option}
              selected={option === value}
              onClick={() => select(option)}
            >
              {option}
            </Chip>
          ))}
          <Chip onClick={() => setSheetOpen(true)} aria-label={`More ${label}`}>
            {options.length > visible.length ? (
              <>
                <MoreHorizontal className="size-4" />
                More
              </>
            ) : (
              <>
                <Plus className="size-4" />
                New
              </>
            )}
          </Chip>
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onOpenChange={(next) => {
          setSheetOpen(next);
          if (!next) setSearch("");
        }}
      >
        <SheetContent
          side="bottom"
          style={{ maxHeight: heightCap }}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="gap-0 p-0 pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader className="shrink-0 px-5 pb-3 pt-5">
            <SheetTitle>{label}</SheetTitle>
            <SheetDescription className="sr-only">
              Search or create a {label.toLowerCase()}.
            </SheetDescription>
          </SheetHeader>
          <div className="shrink-0 px-5 pb-3">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search or add ${label.toLowerCase()}`}
              className="h-12 text-base"
              enterKeyHint="done"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (canCreate) select(trimmed);
                  else if (filtered.length === 1) select(filtered[0]);
                }
              }}
            />
          </div>
          <ul className="flex-1 overflow-y-auto px-2 pb-4">
            {canCreate && (
              <li>
                <button
                  type="button"
                  onClick={() => select(trimmed)}
                  className="flex h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-base font-medium text-primary active:bg-accent/50"
                >
                  <Plus className="size-4" />
                  Add &ldquo;{trimmed}&rdquo;
                </button>
              </li>
            )}
            {filtered.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => select(option)}
                  className={cn(
                    "flex h-12 w-full items-center justify-between rounded-lg px-3 text-left text-base active:bg-accent/50",
                    option === value && "font-semibold"
                  )}
                >
                  {option}
                  {option === value && <Check className="size-4" />}
                </button>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}
