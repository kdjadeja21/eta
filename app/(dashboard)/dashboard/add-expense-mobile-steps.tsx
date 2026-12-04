"use client";

import { useState, type KeyboardEvent } from "react";
import { type UseFormReturn } from "react-hook-form";
import { CalendarIcon } from "lucide-react";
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
  cn,
  formatDate,
  getCategoryOptions,
  getPaidByOptions,
  getSubcategoryOptions,
  getTagOptions,
} from "@/lib/utils";
import { ExpenseType, formatExpenseType } from "@/lib/types";
import type { FormValues } from "./add-expense-dialog";

export const MOBILE_EXPENSE_STEPS = [
  { id: "amount", title: "Amount", fields: ["amount", "date"] },
  { id: "details", title: "Details", fields: ["description", "type"] },
  {
    id: "payment",
    title: "Payment",
    fields: ["paidBy", "category", "subcategory", "tags"],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  fields: readonly (keyof FormValues)[];
}[];

export type MobileExpenseStep = (typeof MOBILE_EXPENSE_STEPS)[number];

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
  onSave: () => void;
  onCancel: () => void;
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
  onSave,
  onCancel,
}: MobileExpenseStepsProps) {
  const step = MOBILE_EXPENSE_STEPS[stepIndex];
  if (!step) return null;

  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === MOBILE_EXPENSE_STEPS.length - 1;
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

      <div className="flex-1 overflow-y-auto px-5 py-5" data-step={step.id}>
        <StepBody
          form={form}
          step={step}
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
            key="save-expense"
            type="button"
            onClick={onSave}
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
            key="next-expense"
            type="button"
            onClick={(event) => {
              event.preventDefault();
              onNext();
            }}
            className="h-12 flex-1 cursor-pointer text-base"
          >
            Next
          </Button>
        )}
      </div>
    </>
  );
}

function StepBody({
  form,
  step,
  records,
  selectedCategory,
  onAdvance,
}: {
  form: UseFormReturn<FormValues>;
  step: MobileExpenseStep;
  records: any[];
  selectedCategory: string;
  onAdvance: () => void;
}) {
  switch (step.id) {
    case "amount":
      return <AmountStep form={form} onAdvance={onAdvance} />;
    case "details":
      return <DetailsStep form={form} onAdvance={onAdvance} />;
    case "payment":
      return (
        <PaymentStep
          form={form}
          records={records}
          selectedCategory={selectedCategory}
        />
      );
    default: {
      const _exhaustive: never = step;
      return _exhaustive;
    }
  }
}

function AmountStep({
  form,
  onAdvance,
}: {
  form: UseFormReturn<FormValues>;
  onAdvance: () => void;
}) {
  const [showCalendar, setShowCalendar] = useState(false);

  return (
    <div className="space-y-4">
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
      <FormField
        control={form.control}
        name="date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Date</FormLabel>
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full justify-start text-base font-normal"
              onClick={() => setShowCalendar((open) => !open)}
              aria-expanded={showCalendar}
            >
              <CalendarIcon className="mr-2 h-4 w-4 opacity-60" />
              {field.value ? formatDate(field.value, "MMM dd, yyyy") : "Pick a date"}
            </Button>
            {showCalendar ? (
              <FormControl>
                <div className="flex justify-center">
                  <Calendar
                    value={field.value}
                    onChange={(value) => {
                      if (value instanceof Date) {
                        field.onChange(value);
                        setShowCalendar(false);
                      }
                    }}
                    disableFutureDates
                  />
                </div>
              </FormControl>
            ) : null}
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

function DetailsStep({
  form,
  onAdvance,
}: {
  form: UseFormReturn<FormValues>;
  onAdvance: () => void;
}) {
  return (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="sr-only">Description</FormLabel>
            <FormControl>
              <Textarea
                autoFocus
                placeholder="What was this for?"
                enterKeyHint="next"
                aria-labelledby="expense-step-title"
                className="min-h-[88px] resize-none text-base"
                {...field}
                onKeyDown={(event) => advanceOnEnter(event, onAdvance)}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Type</FormLabel>
            <div className="grid grid-cols-3 gap-2" role="group">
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
                      "h-12 cursor-pointer px-2 text-sm",
                      selected && "border-primary bg-primary/15 ring-2 ring-primary",
                    )}
                  >
                    {formatExpenseType(type)}
                  </Button>
                );
              })}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

function PaymentStep({
  form,
  records,
  selectedCategory,
}: {
  form: UseFormReturn<FormValues>;
  records: any[];
  selectedCategory: string;
}) {
  return (
    <div className="space-y-4">
      <CreatableStepField
        form={form}
        name="paidBy"
        label="Payment method"
        placeholder="Payment method"
        options={getPaidByOptions(records)}
      />
      <CreatableStepField
        form={form}
        name="category"
        label="Category"
        placeholder="Select a category"
        options={getCategoryOptions(records)}
      />
      <CreatableStepField
        form={form}
        name="subcategory"
        label="Subcategory"
        placeholder="Select a subcategory"
        options={getSubcategoryOptions(records, selectedCategory)}
      />
      <FormField
        control={form.control}
        name="tags"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Tags</FormLabel>
            <FormControl>
              <CustomCreatableSelect
                isMulti
                isClearable
                controlHeight={48}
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
            </FormControl>
            <FormDescription>
              E.g., &ldquo;groceries, monthly, essential&rdquo;
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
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
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <CustomCreatableSelect
              isClearable
              controlHeight={48}
              menuPlacement="auto"
              onChange={(option: { value: string } | null) =>
                field.onChange(option?.value ?? "")
              }
              value={toSelectValue(field.value)}
              options={options}
              placeholder={placeholder}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
