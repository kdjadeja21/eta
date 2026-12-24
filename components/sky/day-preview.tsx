"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useSkyTheme } from "@/components/sky-theme";
import {
  getSkyPhase,
  HORIZON_PHASE,
  type SkyPlace,
  type SunSchedule,
} from "@/lib/sky-phase";
import { cn } from "@/lib/utils";

const BAR_ID = "day-preview";

const SHORTCUTS = [
  { label: "Midnight", minute: 0 },
  { label: "6 am", minute: 360 },
  { label: "Noon", minute: 720 },
  { label: "6 pm", minute: 1080 },
];

/** Sky colors by phase, from noon (0) to full night (1). */
const TRACK_COLORS = [
  { t: 0, rgb: [124, 196, 242] },
  { t: 0.3, rgb: [170, 212, 240] },
  { t: HORIZON_PHASE, rgb: [240, 163, 94] },
  { t: 0.68, rgb: [98, 80, 148] },
  { t: 1, rgb: [28, 44, 84] },
];

function trackColor(t: number) {
  const next = Math.max(
    1,
    TRACK_COLORS.findIndex((stop) => stop.t >= t),
  );
  const from = TRACK_COLORS[next - 1];
  const to = TRACK_COLORS[next];
  const mix = Math.max(0, Math.min(1, (t - from.t) / (to.t - from.t)));
  const rgb = from.rgb.map((value, i) =>
    Math.round(value + (to.rgb[i] - value) * mix),
  );
  return `rgb(${rgb.join(",")})`;
}

/** The sky across one day, following the visitor's sunrise and sunset. */
function dayGradient(date: number, schedule: SunSchedule, place?: SkyPlace) {
  const stops = Array.from({ length: 49 }, (_, i) => {
    const time = new Date(date);
    time.setHours(0, Math.min(i * 30, 1439), 0, 0);
    return trackColor(getSkyPhase(time, schedule, place).t);
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

/** Scrubs the sky through a whole day without changing the saved theme. */
export function DayPreview() {
  const { previewMinute, setPreviewMinute, clock, schedule, place } =
    useSkyTheme();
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

  const date =
    clock && isOpen ? new Date(clock.time).setHours(0, 0, 0, 0) : null;
  const gradient = useMemo(
    () => (date === null ? undefined : dayGradient(date, schedule, place)),
    [date, schedule, place],
  );

  if (previewMinute === null || !clock) return null;

  const time = clock.time.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  const readout = `${clock.label} · ${time}`;
  const PeriodIcon = clock.day ? Sun : Moon;

  return (
    <div
      id={BAR_ID}
      role="region"
      aria-label="Time preview"
      className="fixed inset-x-0 bottom-[var(--vv-offset-bottom)] z-[60] rounded-t-3xl border-t bg-background px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-foreground shadow-[0_-8px_30px_rgb(0_0_0/0.18)] md:inset-x-auto md:bottom-[calc(1.125rem+env(safe-area-inset-bottom))] md:left-1/2 md:w-[400px] md:-translate-x-1/2 md:rounded-3xl md:border md:pb-4 md:shadow-xl"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <PeriodIcon className="size-5" aria-hidden />
        </span>
        <output className="mr-auto">
          <span className="daily-numeric block text-2xl leading-tight tabular-nums">
            {time}
          </span>
          <span className="block text-sm text-muted-foreground">
            {clock.label}
          </span>
        </output>
        <button
          type="button"
          onClick={() => {
            setPreviewMinute(null);
            document
              .querySelector<HTMLElement>('header [aria-label^="Theme"]')
              ?.focus({ preventScroll: true });
          }}
          aria-label="End preview"
          className="h-11 cursor-pointer rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-transform active:scale-95"
        >
          Done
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
        className="day-preview-slider mt-3"
        style={{ "--day-track": gradient } as CSSProperties}
      />
      <div className="mt-2 grid grid-cols-4 gap-2">
        {SHORTCUTS.map(({ label, minute }) => (
          <button
            key={label}
            type="button"
            aria-pressed={previewMinute === minute}
            onClick={() => setPreviewMinute(minute)}
            className={cn(
              "h-10 cursor-pointer rounded-full border text-xs font-bold transition-colors",
              previewMinute === minute
                ? "border-primary bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
