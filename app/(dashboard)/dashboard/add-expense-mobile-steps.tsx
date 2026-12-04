"use client";

import { type KeyboardEvent } from "react";
import { type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import CustomCreatableSelect from "@/components/CustomCreatableSelect";
import {
  getCategoryOptions,
  getPaidByOptions,
  getSubcategoryOptions,
  getTagOptions,
} from "@/lib/utils";
import { ExpenseType, formatExpenseType } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { FormValues } from "./add-expense-dialog";

export const MOBILE_EXPENSE_STEPS = [
  { field: "amount", title: "Amount", required: true },
  { field: "date", title: "Date", required: true },
  { field: "description", title: "Description", required: true },
  { field: "type", title: "Type", required: true },
  { field: "paidBy", title: "Payment method", required: false },
  { field: "category", title: "Category", required: false },
  { field: "subcategory", title: "Subcategory", required: false },
  { field: "tags", title: "Tags", required: false },
] as const;

export type MobileExpenseStep = (typeof MOBILE_EXPENSE_STEPS)[number];
export type MobileExpenseField = MobileExpenseStep["field"];

const EXPENSE_TYPE_CHOICES = [
  ExpenseType.Need,
  ExpenseType.Want,
  ExpenseType.NotSure,
] as const;

interface MobileExpenseStepsProps {
  form: UseFormReturn<FormValues>;
  records: any[];
  selectedCategory: string;
  stepIndex: number;
  isSubmitting: boolean;
  isSubmitDisabled: boolean;
  submitLabel: string;
  submittingLabel: string;
  onBack: () => void;
  onNext: () => void;
  onCancel: () => void;
}

function isOptionalStepEmpty(step: MobileExpenseStep, values: FormValues) {
  switch (step.field) {
    case "paidBy":
      return values.paidBy.trim() === "";
    case "category":
      return values.category.trim() === "";
    case "subcategory":
      return values.subcategory.trim() === "";
    case "tags":
      return values.tags.length === 0;
    case "amount":
    case "date":
    case "description":
    case "type":
      return false;
    default: {
      const _exhaustive: never = step;
      return _exhaustive;
    }
  }
}

function advanceOnEnter(
  event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  onAdvance: () => void,
) {
  if (event.key !== "Enter" || event.shiftKey) return;
  event.preventDefault();
  onAdvance();
}

function toSelectValue(value: string) {
  if (!value) return null;
  return { label: value, value };
}

export function MobileExpenseSteps({
  form,
  records,
  selectedCategory,
  stepIndex,
  isSubmitting,
  isSubmitDisabled,
  submitLabel,
  submittingLabel,
  onBack,
  onNext,
  onCancel,
}: MobileExpenseStepsProps) {
  const step = MOBILE_EXPENSE_STEPS[stepIndex];
  if (!step) return null;

  const values = form.watch();
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === MOBILE_EXPENSE_STEPS.length - 1;
  const showSkip =
    !isLastStep && !step.required && isOptionalStepEmpty(step, values);
  const progress = ((stepIndex + 1) / MOBILE_EXPENSE_STEPS.length) * 100;

  return (
    <>
      <div className="shrink-0 border-b px-5 pb-4">
        <div className="flex items-baseline justify-between gap-3">
          <p id="expense-step-title" className="text-base font-medium">
            {step.title}
          </p>
          <p className="text-sm tabular-nums text-muted-foreground">
            {stepIndex + 1} of {MOBILE_EXPENSE_STEPS.length}
          </p>
        </div>
        <div
          className="mt-3 h-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={MOBILE_EXPENSE_STEPS.length}
          aria-valuenow={stepIndex + 1}
          aria-label={`Step ${stepIndex + 1} of ${MOBILE_EXPENSE_STEPS.length}`}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5" data-step={step.field}>
        <ExpenseStepField
          form={form}
          fieldName={step.field}
          records={records}
          selectedCategory={selectedCategory}
          onAdvance={onNext}
        />
      </div>

      <div className="flex shrink-0 flex-row gap-3 border-t px-5 py-4">
        {isFirstStep ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="h-12 flex-1 cursor-pointer text-base"
          >
            Cancel
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="h-12 flex-1 cursor-pointer text-base"
          >
            Back
          </Button>
        )}
        {isLastStep ? (
          <Button
            type="submit"
            disabled={isSubmitDisabled}
            className="h-12 flex-1 cursor-pointer overflow-hidden text-base"
          >
            <span className="grid" aria-live="polite">
              <span
                className={cn(
                  "col-start-1 row-start-1 transition-all duration-200 ease-out",
                  isSubmitting
                    ? "-translate-y-1 opacity-0"
                    : "translate-y-0 opacity-100",
                )}
              >
                {submitLabel}
              </span>
              <span
                className={cn(
                  "col-start-1 row-start-1 transition-all duration-200 ease-out",
                  isSubmitting
                    ? "translate-y-0 opacity-100"
                    : "translate-y-1 opacity-0",
                )}
              >
                {submittingLabel}
              </span>
            </span>
          </Button>
        ) : (
          <Button
            type="button"
            onClick={onNext}
            className="h-12 flex-1 cursor-pointer text-base"
          >
            {showSkip ? "Skip" : "Next"}
          </Button>
        )}
      </div>
    </>
  );
}

function ExpenseStepField({
  form,
  fieldName,
  records,
  selectedCategory,
  onAdvance,
}: {
  form: UseFormReturn<FormValues>;
  fieldName: MobileExpenseField;
  records: any[];
  selectedCategory: string;
  onAdvance: () => void;
}) {
  switch (fieldName) {
    case "amount":
      return (
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Amount</FormLabel>
              <FormControl>
                <Input
                  autoFocus
                  type="number"
                  inputMode="decimal"
                  enterKeyHint="next"
                  placeholder="0.00"
                  className="h-14 text-2xl"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  aria-labelledby="expense-step-title"
                  value={
                    field.value === undefined || Number.isNaN(field.value)
                      ? ""
                      : field.value
                  }
                  onChange={(event) => {
                    const raw = event.target.value;
                    if (raw === "") {
                      field.onChange(undefined);
                      return;
                    }
                    const parsed = parseFloat(raw);
                    field.onChange(Number.isNaN(parsed) ? undefined : parsed);
                  }}
                  onKeyDown={(event) => advanceOnEnter(event, onAdvance)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    case "date":
      return (
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Date</FormLabel>
              <FormControl>
                <div className="flex justify-center" aria-labelledby="expense-step-title">
                  <Calendar
                    value={field.value}
                    onChange={(value) => {
                      if (value instanceof Date) field.onChange(value);
                    }}
                    disableFutureDates
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    case "description":
      return (
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Description</FormLabel>
              <FormControl>
                <Textarea
                  autoFocus
                  placeholder="Enter a description"
                  enterKeyHint="next"
                  aria-labelledby="expense-step-title"
                  className="min-h-[120px] resize-none text-base"
                  {...field}
                  onKeyDown={(event) => advanceOnEnter(event, onAdvance)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    case "type":
      return (
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Type</FormLabel>
              <FormControl>
                <div
                  className="flex flex-col gap-3"
                  role="group"
                  aria-labelledby="expense-step-title"
                >
                  {EXPENSE_TYPE_CHOICES.map((type) => {
                    const selected = field.value === type;
                    return (
                      <Button
                        key={type}
                        type="button"
                        variant="outline"
                        aria-pressed={selected}
                        onClick={() => field.onChange(type)}
                        className={cn(
                          "h-14 cursor-pointer justify-start text-base",
                          selected && "border-primary bg-primary/15 ring-2 ring-primary",
                        )}
                      >
                        {formatExpenseType(type)}
                      </Button>
                    );
                  })}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    case "paidBy":
      return (
        <CreatableStepField
          form={form}
          name="paidBy"
          label="Payment method"
          placeholder="Payment method"
          options={getPaidByOptions(records)}
        />
      );
    case "category":
      return (
        <CreatableStepField
          form={form}
          name="category"
          label="Category"
          placeholder="Select a category"
          options={getCategoryOptions(records)}
        />
      );
    case "subcategory":
      return (
        <CreatableStepField
          form={form}
          name="subcategory"
          label="Subcategory"
          placeholder="Select a subcategory"
          options={getSubcategoryOptions(records, selectedCategory)}
        />
      );
    case "tags":
      return (
        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Tags</FormLabel>
              <FormControl>
                <div aria-labelledby="expense-step-title">
                  <CustomCreatableSelect
                    isMulti
                    isClearable
                    menuPlacement="auto"
                    onChange={(options: { value: string }[] | null) =>
                      field.onChange(
                        options ? options.map((option) => option.value) : [],
                      )
                    }
                    value={(field.value || []).map((tag) => ({
                      label: tag,
                      value: tag,
                    }))}
                    options={getTagOptions(records)}
                    placeholder="Enter tags"
                  />
                </div>
              </FormControl>
              <FormDescription>
                E.g., &ldquo;groceries, monthly, essential&rdquo;
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    default: {
      const _exhaustive: never = fieldName;
      return _exhaustive;
    }
  }
}

function CreatableStepField({
  form,
  name,
  label,
  placeholder,
  options,
}: {
  form: UseFormReturn<FormValues>;
  name: "paidBy" | "category" | "subcategory";
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="sr-only">{label}</FormLabel>
          <FormControl>
            <div aria-labelledby="expense-step-title">
              <CustomCreatableSelect
                isClearable
                menuPlacement="auto"
                onChange={(option: { value: string } | null) =>
                  field.onChange(option?.value ?? "")
                }
                value={toSelectValue(field.value)}
                options={options}
                placeholder={placeholder}
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
