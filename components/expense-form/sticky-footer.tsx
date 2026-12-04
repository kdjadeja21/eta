"use client";

import { Button } from "@/components/ui/button";
import { EXPENSE_FORM_ID } from "./schema";

interface StickyFooterProps {
  label: string;
  isSubmitting: boolean;
  disabled?: boolean;
}

export function StickyFooter({ label, isSubmitting, disabled }: StickyFooterProps) {
  return (
    <div className="shrink-0 border-t bg-background px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
      <Button
        type="submit"
        form={EXPENSE_FORM_ID}
        disabled={disabled || isSubmitting}
        className="h-12 w-full text-base"
      >
        {isSubmitting ? "Saving..." : label}
      </Button>
    </div>
  );
}
