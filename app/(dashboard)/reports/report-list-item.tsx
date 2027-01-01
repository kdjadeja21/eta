"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { format } from "date-fns";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  markSwipeActionsHintSeen,
  useSwipeActionsHint,
} from "@/hooks/use-swipe-actions-hint";
import { useFormattedCurrency } from "@/lib/currency-utils";
import type { Report } from "@/lib/report-service";

const ACTIONS_WIDTH = 88;
const LOCK_THRESHOLD = 8;
const SNAP_TRANSITION = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)";

interface SwipeState {
  startX: number;
  startY: number;
  startOffset: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  locked: "h" | "v" | null;
  pointerId: number;
}

interface ReportListItemProps {
  report: Report;
  index: number;
  onDelete: (report: Report) => void;
}

export function ReportListItem({ report, index, onDelete }: ReportListItemProps) {
  const formatCurrency = useFormattedCurrency();
  const top = report.summary.topCategories?.[0];
  const count = report.summary.transactionCount;
  const slideRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<SwipeState | null>(null);
  const offsetRef = useRef(0);
  const suppressClickRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);

  const setOffset = useCallback((value: number, animate: boolean) => {
    const el = slideRef.current;
    if (!el) return;
    offsetRef.current = value;
    el.style.transition = animate ? SNAP_TRANSITION : "none";
    el.style.transform = `translate3d(${value}px, 0, 0)`;
    const actions = actionsRef.current;
    if (actions) {
      const progress = Math.min(1, Math.max(0, -value / ACTIONS_WIDTH));
      actions.style.transition = animate
        ? "opacity 200ms ease-out, transform 260ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";
      actions.style.opacity = String(progress);
      actions.style.transform = `scale(${0.92 + 0.08 * progress})`;
    }
  }, []);

  const snapTo = useCallback(
    (open: boolean) => {
      setOffset(open ? -ACTIONS_WIDTH : 0, true);
      setIsOpen(open);
    },
    [setOffset],
  );
  const cancelPeek = useSwipeActionsHint(index === 0, setOffset, slideRef);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: PointerEvent) => {
      if (!slideRef.current?.parentElement?.contains(event.target as Node)) {
        snapTo(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [isOpen, snapTo]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    suppressClickRef.current = false;
    cancelPeek();
    if (e.pointerType === "mouse") return;
    swipeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startOffset: offsetRef.current,
      lastX: e.clientX,
      lastTime: e.timeStamp,
      velocity: 0,
      locked: null,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipeRef.current;
    if (!s || s.pointerId !== e.pointerId) return;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    if (!s.locked) {
      if (Math.abs(dx) < LOCK_THRESHOLD && Math.abs(dy) < LOCK_THRESHOLD) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        s.locked = "h";
        e.currentTarget.setPointerCapture(e.pointerId);
      } else {
        s.locked = "v";
        swipeRef.current = null;
        return;
      }
    }
    const dt = e.timeStamp - s.lastTime;
    if (dt > 0) s.velocity = (e.clientX - s.lastX) / dt;
    s.lastX = e.clientX;
    s.lastTime = e.timeStamp;

    let next = s.startOffset + dx;
    if (next > 0) next = next * 0.25;
    else if (next < -ACTIONS_WIDTH)
      next = -ACTIONS_WIDTH + (next + ACTIONS_WIDTH) * 0.25;
    setOffset(next, false);
  };

  const finishSwipe = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (!s || s.locked !== "h") return;
    markSwipeActionsHintSeen();
    suppressClickRef.current = true;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const current = offsetRef.current;
    if (Math.abs(s.velocity) > 0.4) {
      snapTo(s.velocity < 0);
    } else {
      snapTo(current < -ACTIONS_WIDTH / 2);
    }
  };

  const handleLinkClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      event.preventDefault();
      return;
    }
    if (isOpen) {
      event.preventDefault();
      snapTo(false);
    }
  };

  const summary = (
    <>
      <span className="min-w-0">
        <span className="daily-display block text-lg md:text-xl">
          {report.monthLabel}
        </span>
        <span className="block truncate text-[13px] text-muted-foreground">
          {top
            ? `Top: ${top.category} (${formatCurrency(top.amount)})`
            : `Generated ${format(report.generatedAt, "MMM dd, yyyy")}`}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="daily-numeric block text-lg md:text-xl">
          {formatCurrency(report.summary.totalSpent)}
        </span>
        <span className="block text-[13px] text-muted-foreground">
          {count} transaction{count === 1 ? "" : "s"}
        </span>
      </span>
    </>
  );

  return (
    <li>
      <div className="relative overflow-hidden md:hidden">
        <div
          ref={actionsRef}
          className="absolute inset-y-0 right-0 flex origin-right items-center pl-3 opacity-0"
          style={{ width: ACTIONS_WIDTH }}
          aria-hidden={!isOpen}
        >
          <button
            type="button"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => {
              snapTo(false);
              onDelete(report);
            }}
            className="flex h-[60px] flex-1 flex-col items-center justify-center gap-1 rounded-[14px] bg-destructive/10 text-[12px] font-bold text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
        <div
          ref={slideRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishSwipe}
          onPointerCancel={finishSwipe}
          className="relative bg-background will-change-transform"
          style={{ touchAction: "pan-y" }}
        >
          <Link
            href={`/reports/${report.id}`}
            onClick={handleLinkClick}
            className="flex min-w-0 items-center justify-between gap-4 py-4 transition-colors hover:text-primary"
          >
            {summary}
          </Link>
        </div>
      </div>

      <div className="hidden items-center gap-1 md:flex">
        <Link
          href={`/reports/${report.id}`}
          className="flex min-w-0 flex-1 items-center justify-between gap-4 py-4 transition-colors hover:text-primary"
        >
          {summary}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0 text-muted-foreground"
              aria-label={`${report.monthLabel} report options`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem
              onClick={() => onDelete(report)}
              className="cursor-pointer gap-2 text-destructive focus:text-destructive"
            >
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
