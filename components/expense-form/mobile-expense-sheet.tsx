"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FieldErrors, UseFormReturn } from "react-hook-form";
import { ChevronRight, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Expense } from "@/lib/expense-service";
import {
  getCategoryOptions,
  getPaidByOptions,
  getSubcategoryOptions,
  getTagOptions,
} from "@/lib/utils";
import { AmountInput } from "./amount-input";
import { Chip } from "./chip";
import { ChipPicker } from "./chip-picker";
import { DateChips } from "./date-chips";
import { MoreDetailsSheet } from "./more-details-sheet";
import { mergeOptions, rankByFrequency } from "./options";
import { EXPENSE_FORM_ID, type ExpenseFormValues } from "./schema";
import { StickyFooter } from "./sticky-footer";
import { TypeSegmented } from "./type-segmented";
import { getSheetHeightCap, useVisualViewportHeight } from "./use-visual-viewport-height";

interface MobileExpenseSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClosed?: () => void;
  form: UseFormReturn<ExpenseFormValues>;
  records: Expense[];
  expense?: Expense | null;
  isSubmitting: boolean;
  onValidSubmit: (values: ExpenseFormValues) => Promise<void>;
  onDelete?: (expense: Expense) => void;
}

const optionValues = (options: { value: string }[]) =>
  options.map((option) => option.value);

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  );
}

export function MobileExpenseSheet({
  open,
  onOpenChange,
  onClosed,
  form,
  records,
  expense,
  isSubmitting,
  onValidSubmit,
  onDelete,
}: MobileExpenseSheetProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const appliedDefaultPaidBy = useRef(false);

  const isEditMode = Boolean(expense);
  const viewportHeight = useVisualViewportHeight(open);
  const sheetHeight = getSheetHeightCap(viewportHeight, 94);
  const { errors, isDirty } = form.formState;

  const amount = form.watch("amount");
  const date = form.watch("date");
  const description = form.watch("description");
  const type = form.watch("type");
  const paidBy = form.watch("paidBy");
  const category = form.watch("category");
  const subcategory = form.watch("subcategory");
  const tags = form.watch("tags");

  const setField = <K extends keyof ExpenseFormValues>(
    name: K,
    value: ExpenseFormValues[K]
  ) =>
    form.setValue(name, value as never, {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    });

  useEffect(() => {
    if (!open) appliedDefaultPaidBy.current = false;
  }, [open]);

  useEffect(() => {
    if (!open || isEditMode || appliedDefaultPaidBy.current) return;
    if (records.length === 0) return;
    appliedDefaultPaidBy.current = true;
    if (!form.getValues("paidBy") && records[0]?.paidBy) {
      form.setValue("paidBy", records[0].paidBy);
    }
  }, [open, isEditMode, records, form]);

  const paidByOptions = useMemo(
    () =>
      mergeOptions(
        rankByFrequency(records.map((r) => r.paidBy)),
        optionValues(getPaidByOptions([]))
      ),
    [records]
  );
  const categoryOptions = useMemo(
    () =>
      mergeOptions(
        rankByFrequency(records.map((r) => r.category)),
        optionValues(getCategoryOptions([]))
      ),
    [records]
  );
  const subcategoryOptions = useMemo(
    () =>
      mergeOptions(
        rankByFrequency(
          records.filter((r) => r.category === category).map((r) => r.subcategory)
        ),
        optionValues(getSubcategoryOptions([], category))
      ),
    [records, category]
  );
  const tagOptions = useMemo(
    () =>
      mergeOptions(
        rankByFrequency(records.flatMap((r) => r.tags ?? [])),
        optionValues(getTagOptions([]))
      ),
    [records]
  );

  const suggestions = useMemo(() => {
    const query = description.trim().toLowerCase();
    if (query.length < 2) return [];
    const unique = Array.from(
      new Set(records.map((r) => r.description).filter((d): d is string => Boolean(d)))
    );
    return unique
      .filter((d) => d.toLowerCase().includes(query) && d.toLowerCase() !== query)
      .slice(0, 4);
  }, [records, description]);

  const applySuggestion = (text: string) => {
    const match = records.find((r) => r.description === text);
    setField("description", text);
    if (!match) return;
    setField("type", match.type);
    if (match.paidBy) setField("paidBy", match.paidBy);
    setField("category", match.category ?? "");
    setField("subcategory", match.subcategory ?? "");
    setField("tags", match.tags ?? []);
  };

  const detailsSummary = [category, subcategory, tags.length ? `${tags.length} tag${tags.length > 1 ? "s" : ""}` : ""]
    .filter(Boolean)
    .join(" · ");

  const requestClose = (next: boolean) => {
    if (next) {
      onOpenChange(true);
      return;
    }
    if (isDirty && !isSubmitting) {
      setDiscardOpen(true);
      return;
    }
    onOpenChange(false);
  };

  const scrollToFirstError = (_errors: FieldErrors<ExpenseFormValues>) => {
    requestAnimationFrame(() => {
      const target = bodyRef.current?.querySelector<HTMLElement>('[data-invalid="true"]');
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent
          side="bottom"
          onCloseAutoFocus={(event) => {
            if (!onClosed) return;
            event.preventDefault();
            onClosed();
          }}
          onOpenAutoFocus={(event) => event.preventDefault()}
          style={{ height: sheetHeight, maxHeight: sheetHeight }}
          className="gap-0 p-0"
        >
          <div className="flex shrink-0 justify-center pb-1 pt-3">
            <div className="h-1 w-10 rounded-full bg-muted-foreground/25" />
          </div>
          <SheetHeader className="shrink-0 flex-row items-center justify-between border-b px-5 pb-3 pt-1 pr-16">
            <div>
              <SheetTitle className="text-lg">
                {isEditMode ? "Edit expense" : "Add expense"}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {isEditMode ? "Update the expense details." : "Enter the expense details."}
              </SheetDescription>
            </div>
            {isEditMode && onDelete && (
              <button
                type="button"
                aria-label="Delete expense"
                onClick={() => setDeleteOpen(true)}
                className="flex size-11 items-center justify-center rounded-full text-destructive active:bg-destructive/10"
              >
                <Trash2 className="size-5" />
              </button>
            )}
          </SheetHeader>

          <div ref={bodyRef} className="flex-1 space-y-6 overflow-y-auto px-5 py-4">
            <form
              id={EXPENSE_FORM_ID}
              noValidate
              onSubmit={form.handleSubmit(onValidSubmit, scrollToFirstError)}
              className="space-y-6"
            >
              <div>
                <AmountInput
                  value={amount}
                  onChange={(v) => setField("amount", v as number)}
                  invalid={Boolean(errors.amount)}
                  autoFocus={open && !isEditMode}
                />
                <div className="text-center">
                  <FieldError message={errors.amount?.message} />
                </div>
              </div>

              <TypeSegmented value={type} onChange={(v) => setField("type", v)} />

              <div data-invalid={errors.description ? "true" : undefined}>
                <label htmlFor="expense-description" className="mb-2 block text-sm font-medium">
                  What was it for?
                </label>
                <Input
                  id="expense-description"
                  value={description}
                  onChange={(e) => setField("description", e.target.value)}
                  placeholder="e.g. Lunch at office"
                  enterKeyHint="next"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.description)}
                  className="h-12 text-base"
                />
                <FieldError message={errors.description?.message} />
                {suggestions.length > 0 && (
                  <div className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1">
                    {suggestions.map((text) => (
                      <Chip key={text} onClick={() => applySuggestion(text)}>
                        {text}
                      </Chip>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-2 text-sm font-medium">Date</h3>
                <DateChips value={date} onChange={(v) => setField("date", v)} />
                <FieldError message={errors.date?.message} />
              </div>

              <div data-invalid={errors.paidBy ? "true" : undefined}>
                <h3 className="mb-2 text-sm font-medium">Paid with</h3>
                <ChipPicker
                  label="Payment method"
                  value={paidBy}
                  options={paidByOptions}
                  onChange={(v) => setField("paidBy", v)}
                  variant="dropdown"
                  placeholder="Select payment method"
                  invalid={Boolean(errors.paidBy)}
                />
                <FieldError message={errors.paidBy?.message} />
              </div>

              <button
                type="button"
                onClick={() => setDetailsOpen(true)}
                className="flex min-h-14 w-full items-center justify-between rounded-xl border px-4 text-left active:bg-accent/50"
              >
                <span>
                  <span className="block text-sm font-medium">More details</span>
                  <span className="block text-sm text-muted-foreground">
                    {detailsSummary || "Category, subcategory, tags (optional)"}
                  </span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground" />
              </button>
            </form>
          </div>

          <StickyFooter
            label={isEditMode ? "Update" : "Save"}
            isSubmitting={isSubmitting}
            disabled={isEditMode && !isDirty}
          />
        </SheetContent>
      </Sheet>

      <MoreDetailsSheet
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        category={category}
        subcategory={subcategory}
        tags={tags}
        categoryOptions={categoryOptions}
        subcategoryOptions={subcategoryOptions}
        tagOptions={tagOptions}
        onCategoryChange={(v) => {
          setField("category", v);
          setField("subcategory", "");
        }}
        onSubcategoryChange={(v) => setField("subcategory", v)}
        onTagsChange={(v) => setField("tags", v)}
      />

      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes that will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setDiscardOpen(false);
                onOpenChange(false);
                form.reset();
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete expense?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setDeleteOpen(false);
                if (expense && onDelete) {
                  onOpenChange(false);
                  onDelete(expense);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
