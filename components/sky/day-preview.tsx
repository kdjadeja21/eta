"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSkyTheme } from "@/components/sky-theme";

const BAR_ID = "day-preview";

/** Scrubs the sky through a whole day without changing the saved theme. */
export function DayPreview() {
  const { previewMinute, setPreviewMinute, clock } = useSkyTheme();
  const sliderRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const isOpen = previewMinute !== null;

  useEffect(() => () => setPreviewMinute(null), [pathname, setPreviewMinute]);

  useEffect(() => {
    if (!isOpen) return;

    sliderRef.current?.focus({ preventScroll: true });
    if (window.scrollY > 50) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
      window.scrollTo({ top: 0, behavior: reduce.matches ? "auto" : "smooth" });
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewMinute(null);
    };
    // Using any other control means the visitor is done previewing.
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (
        !target.closest(`#${BAR_ID}`) &&
        target.closest("button, input, select")
      ) {
        setPreviewMinute(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick, true);
    };
  }, [isOpen, setPreviewMinute]);

  if (previewMinute === null || !clock) return null;

  const readout = `${clock.label} · ${clock.time.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  })}`;

  return (
    <div
      id={BAR_ID}
      role="region"
      aria-label="Time preview"
      className="fixed bottom-[calc(1.125rem+env(safe-area-inset-bottom))] left-1/2 z-[60] w-[min(400px,94%)] -translate-x-1/2 rounded-2xl border bg-background px-4 py-3 text-foreground shadow-xl max-md:bottom-[calc(5.0625rem+env(safe-area-inset-bottom)+var(--vv-offset-bottom))]"
    >
      <div className="flex items-center justify-between gap-2">
        <output className="text-sm font-bold">{readout}</output>
        <button
          type="button"
          onClick={() => {
            setPreviewMinute(null);
            document
              .querySelector<HTMLElement>('header [aria-label^="Theme"]')
              ?.focus({ preventScroll: true });
          }}
          className="min-h-8 cursor-pointer text-sm font-bold text-primary"
        >
          End preview
        </button>
      </div>
      <input
        ref={sliderRef}
        type="range"
        min={0}
        max={1439}
        step={1}
        value={previewMinute}
        onChange={(event) => setPreviewMinute(Number(event.target.value))}
        aria-label="Preview time of day"
        aria-valuetext={readout}
        className="block h-8 w-full cursor-pointer accent-[var(--primary)]"
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <small>Midnight</small>
        <small>6 am</small>
        <small>Noon</small>
        <small>6 pm</small>
        <small>Midnight</small>
      </div>
    </div>
  );
}
