"use client";

import { useEffect, useState, useRef } from "react";
import { CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface GenerateReportProgressProps {
  month: string;
  onDone: (reportId: string) => void;
  onError: () => void;
}

// Stages shown during the initial animated warm-up (before server responds).
// The final "Done!" stage is shown only once the server actually returns.
const WARMUP_STAGES = [
  { label: "Fetching expenses", targetProgress: 22, durationMs: 900 },
  { label: "Categorizing with AI", targetProgress: 52, durationMs: 1400 },
  { label: "Crunching numbers", targetProgress: 72, durationMs: 800 },
  { label: "Saving report", targetProgress: 85, durationMs: 600 },
];

const ALL_STAGE_LABELS = [
  "Fetching expenses",
  "Categorizing with AI",
  "Crunching numbers",
  "Saving report",
  "Done!",
];

export function GenerateReportProgress({
  month,
  onDone,
  onError,
}: GenerateReportProgressProps) {
  const [progress, setProgress] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  // Use a ref for waiting-for-server state to avoid stale closures
  const [isWaiting, setIsWaiting] = useState(false);

  // Store callbacks in refs so they never trigger the effect again
  const onDoneRef = useRef(onDone);
  const onErrorRef = useRef(onError);
  onDoneRef.current = onDone;
  onErrorRef.current = onError;

  // Hold the in-flight fetch Promise across React Strict Mode remounts so the
  // API is only called once even when the effect is double-invoked.
  const fetchPromiseRef = useRef<Promise<Response> | null>(null);

  // Only depends on `month` — stable for the lifetime of this overlay
  useEffect(() => {
    let cancelled = false;

    const animate = (from: number, to: number, durationMs: number) =>
      new Promise<void>((resolve) => {
        const start = performance.now();
        const tick = () => {
          if (cancelled) return resolve();
          const t = Math.min((performance.now() - start) / durationMs, 1);
          const eased = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
          setProgress(from + (to - from) * eased);
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });

    const sleep = (ms: number) =>
      new Promise<void>((r) => setTimeout(r, ms));

    const run = async () => {
      // Reuse an already-started request (Strict Mode remount) rather than
      // firing a second one. The ref persists across the cleanup/remount cycle.
      if (!fetchPromiseRef.current) {
        // Use the timezone offset for the middle of the target month so DST
        // changes between now and the report month don't affect the boundaries.
        const [year, monthNum] = month.split("-").map(Number);
        const timezoneOffset = new Date(year, monthNum - 1, 15).getTimezoneOffset();

        fetchPromiseRef.current = fetch("/api/reports/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ month, timezoneOffset }),
        });
      }
      const fetchPromise = fetchPromiseRef.current;

      // Run warm-up stage animations concurrently with the fetch
      for (let i = 0; i < WARMUP_STAGES.length; i++) {
        if (cancelled) return;
        setStageIndex(i);
        const prev = i === 0 ? 0 : WARMUP_STAGES[i - 1].targetProgress;
        await animate(prev, WARMUP_STAGES[i].targetProgress, WARMUP_STAGES[i].durationMs);
      }

      // Warm-up done — wait for the server. Show a gentle indeterminate pulse.
      if (cancelled) return;
      setIsWaiting(true);

      let res: Response;
      try {
        res = await fetchPromise;
      } catch (err: any) {
        if (!cancelled) setError(err.message ?? "Network error — could not reach server");
        return;
      }

      if (cancelled) return;
      setIsWaiting(false);

      if (!res.ok) {
        let msg = "Failed to generate report";
        try {
          const data = await res.json();
          msg = data.error ?? msg;
        } catch {}
        if (!cancelled) setError(msg);
        return;
      }

      let data: { reportId: string };
      try {
        data = await res.json();
      } catch {
        if (!cancelled) setError("Server returned an unexpected response");
        return;
      }

      // Snap to Done
      if (cancelled) return;
      setStageIndex(ALL_STAGE_LABELS.length - 1);
      await animate(WARMUP_STAGES[WARMUP_STAGES.length - 1].targetProgress, 100, 500);
      setIsDone(true);
      await sleep(700);
      if (!cancelled) onDoneRef.current(data.reportId);
    };

    run();

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]); // intentionally omit callbacks — stored in refs above

  const currentLabel = isDone
    ? "Done!"
    : isWaiting
      ? "Waiting for AI…"
      : ALL_STAGE_LABELS[stageIndex];

  const heading = error
    ? "Couldn't generate report"
    : isDone
      ? "Report ready"
      : "Generating report";

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#07111c]/80 p-4 backdrop-blur-md">
      <div className="w-full max-w-lg overflow-hidden rounded-[28px] border border-white/10 bg-card shadow-2xl">
        <div className="relative h-36 overflow-hidden md:h-44">
          <div
            className="absolute inset-0 bg-cover bg-[center_62%] daily-art"
            style={{ backgroundImage: 'url("/daily-view/ledger-night.webp")' }}
            aria-hidden
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-3 flex justify-center">
            <span
              className={cn(
                "flex size-12 items-center justify-center rounded-full shadow-lg",
                error
                  ? "bg-destructive text-destructive-foreground"
                  : isDone
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/90 text-primary-foreground report-generate-pulse",
              )}
            >
              {error ? (
                <span className="text-lg font-bold" aria-hidden>
                  !
                </span>
              ) : isDone ? (
                <CheckCircle2 className="size-6" aria-hidden />
              ) : (
                <Sparkles className="size-5" aria-hidden />
              )}
            </span>
          </div>
        </div>

        <div className="space-y-5 px-5 pb-6 pt-2 md:px-8 md:pb-8">
          <div className="text-center">
            <h2 className="daily-display text-3xl md:text-4xl">{heading}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {error
                ? "The report could not be created. You can go back and try again."
                : isDone
                  ? `Your ${formatMonthLabel(month)} report is ready`
                  : (
                    <>
                      Analysing your expenses for{" "}
                      <span className="font-medium text-foreground">
                        {formatMonthLabel(month)}
                      </span>
                    </>
                  )}
            </p>
          </div>

          {!error && (
            <>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span
                    className={cn(
                      "font-medium transition-colors duration-300",
                      isDone ? "text-primary" : "text-foreground",
                    )}
                  >
                    {currentLabel}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {isWaiting ? "…" : `${Math.round(progress)}%`}
                  </span>
                </div>
                <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                  {isWaiting ? (
                    <div className="report-indeterminate absolute inset-y-0 left-0 w-2/5 rounded-full bg-primary" />
                  ) : (
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-primary"
                      style={{ width: `${progress}%` }}
                    />
                  )}
                </div>
              </div>

              <ol className="space-y-2">
                {ALL_STAGE_LABELS.map((label, i) => {
                  const isCompleted =
                    isDone ||
                    (i < stageIndex && !isWaiting) ||
                    (isWaiting && i < WARMUP_STAGES.length);
                  const isCurrent =
                    !isDone &&
                    ((isWaiting && i === WARMUP_STAGES.length - 1) ||
                      (!isWaiting && i === stageIndex));

                  return (
                    <li
                      key={label}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl px-3 py-2 text-sm transition-colors duration-300",
                        isCompleted && "text-primary",
                        isCurrent &&
                          "bg-primary/10 font-medium text-foreground report-generate-pulse",
                        !isCompleted &&
                          !isCurrent &&
                          "text-muted-foreground",
                      )}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : isCurrent ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" />
                      ) : (
                        <div className="h-4 w-4 shrink-0 rounded-full border border-muted-foreground/50" />
                      )}
                      <span>{label}</span>
                    </li>
                  );
                })}
              </ol>
            </>
          )}

          {error && (
            <div className="space-y-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
              <p className="font-medium text-destructive">Report generation failed</p>
              <p className="text-foreground">{error}</p>
              <Button
                type="button"
                onClick={onErrorRef.current}
                className="h-11 w-full cursor-pointer rounded-full font-bold"
              >
                Go back
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatMonthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}
