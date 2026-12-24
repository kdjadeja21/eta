"use client";

import type { ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAmountPrivacy } from "@/components/amount-privacy";

export function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-8 shrink-0 items-center justify-center rounded-full daily-step transition active:scale-95 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function PrivacyToggle() {
  const { isHidden, toggle } = useAmountPrivacy();
  const label = isHidden ? "Show amounts" : "Hide amounts";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggle}
      className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-full opacity-70 transition hover:opacity-100 active:scale-95 md:mt-2.5"
    >
      {isHidden ? (
        <EyeOff className="size-[21px]" aria-hidden />
      ) : (
        <Eye className="size-[21px]" aria-hidden />
      )}
    </button>
  );
}
