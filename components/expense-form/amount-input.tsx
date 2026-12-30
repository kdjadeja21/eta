"use client";

import { useEffect, useRef, useState } from "react";
import { useCurrency } from "@/components/currency-context";
import { cn } from "@/lib/utils";

interface AmountInputProps {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  invalid?: boolean;
  autoFocus?: boolean;
}

function formatText(raw: string, currencyName: string): string {
  if (raw === "") return "";
  const [intPart, decPart] = raw.split(".");
  const locale = currencyName === "INR" ? "en-IN" : "en-US";
  const formattedInt = intPart === "" ? "0" : Number(intPart).toLocaleString(locale);
  return decPart === undefined ? formattedInt : `${formattedInt}.${decPart}`;
}

export function AmountInput({ value, onChange, invalid, autoFocus }: AmountInputProps) {
  const { currency } = useCurrency();
  const [raw, setRaw] = useState(value === undefined ? "" : String(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const parsed = raw === "" || raw === "." ? undefined : parseFloat(raw);
    if (parsed !== value) setRaw(value === undefined ? "" : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!autoFocus) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 350);
    return () => window.clearTimeout(id);
  }, [autoFocus]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let next = e.target.value.replace(/,/g, "").replace(/[^\d.]/g, "");
    const firstDot = next.indexOf(".");
    if (firstDot !== -1) {
      next =
        next.slice(0, firstDot + 1) +
        next.slice(firstDot + 1).replace(/\./g, "").slice(0, 2);
    }
    next = next.replace(/^0+(?=\d)/, "");
    setRaw(next);
    const parsed = next === "" || next === "." ? undefined : parseFloat(next);
    onChange(parsed !== undefined && Number.isNaN(parsed) ? undefined : parsed);
  };

  return (
    <div
      className={cn(
        "flex items-center justify-center gap-2 py-2",
        invalid && "text-destructive"
      )}
      data-invalid={invalid ? "true" : undefined}
    >
      <span className="text-3xl font-semibold text-muted-foreground">{currency.symbol}</span>
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        enterKeyHint="next"
        aria-label="Amount"
        aria-invalid={invalid}
        placeholder="0"
        value={formatText(raw, currency.name)}
        onChange={handleChange}
        className="w-full max-w-[14rem] bg-transparent text-center text-5xl font-bold tracking-tight outline-none placeholder:text-muted-foreground/40"
      />
    </div>
  );
}
