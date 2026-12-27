"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { format } from "date-fns";
import { Pencil, Trash2 } from "lucide-react";
import { PendingSyncBadge } from "@/components/pending-sync-icon";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import {
  markSwipeActionsHintSeen,
  useSwipeActionsHint,
} from "@/hooks/use-swipe-actions-hint";
import { cn } from "@/lib/utils";
import { getCategoryIcon } from "@/lib/category-icons";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { getExpenseTypeBadge } from "@/lib/expense-type-styles";
import { formatExpenseType } from "@/lib/types";

const ACTIONS_WIDTH = 148;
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

interface ExpenseListItemProps {
  expense: OptimisticExpense;
  index: number;
  onEdit: (expense: OptimisticExpense) => void;
  onDelete: (expense: OptimisticExpense) => void;
}

export function ExpenseListItem({
  expense,
  index,
  onEdit,
  onDelete,
}: ExpenseListItemProps) {
  const formatCurrency = useFormattedCurrency();
  const slideRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<SwipeState | null>(null);
  const offsetRef = useRef(0);
  const [isOpen, setIsOpen] = useState(false);
  const disabled = expense.pending;

  const setOffset = useCallback((value: number, animate: boolean) => {
    const el = slideRef.current;
    if (!el) return;
    offsetRef.current = value;
    el.style.transition = animate ? SNAP_TRANSITION : "none";
    el.style.transform = `translate3d(${value}px, 0, 0)`;
    const actions = actionsRef.current;
    if (actions) {
      const progress = Math.min(1, Math.max(0, -value / ACTIONS_WIDTH));
      actions.style.transition = animate ? "opacity 200ms ease-out, transform 260ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
      actions.style.opacity = String(progress);
      actions.style.transform = `scale(${0.92 + 0.08 * progress})`;
    }
  }, []);

  const snapTo = useCallback(
    (open: boolean) => {
      setOffset(open ? -ACTIONS_WIDTH : 0, true);
      setIsOpen(open);
    },
    [setOffset]
  );
  const cancelPeek = useSwipeActionsHint(
    index === 0 && !disabled,
    setOffset,
    slideRef,
  );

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
    cancelPeek();
    if (disabled || e.pointerType === "mouse") return;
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
    else if (next < -ACTIONS_WIDTH) next = -ACTIONS_WIDTH + (next + ACTIONS_WIDTH) * 0.25;
    setOffset(next, false);
  };

  const finishSwipe = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (!s || s.locked !== "h") return;
    markSwipeActionsHintSeen();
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

  const handleAction = (action: (expense: OptimisticExpense) => void) => {
    snapTo(false);
    action(expense);
  };

  const { icon: Icon, bg, color } = getCategoryIcon(expense.category);

  const title =
    expense.description?.trim() ||
    expense.subcategory ||
    expense.category;

  const detail =
    expense.subcategory && expense.subcategory !== title
      ? expense.subcategory
      : expense.category;

  const subtitle = [format(expense.date, "h:mm a"), detail]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="relative overflow-hidden border-b animate-in fade-in slide-in-from-bottom-1 fill-mode-both"
      style={{ animationDelay: `${index * 40}ms`, animationDuration: "300ms" }}
    >
      <div
        ref={actionsRef}
        className="absolute inset-y-0 right-0 flex origin-right items-center gap-1.5 pl-3 opacity-0"
        style={{ width: ACTIONS_WIDTH }}
        aria-hidden={!isOpen}
      >
        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          onClick={() => handleAction(onEdit)}
          className="flex h-[60px] flex-1 flex-col items-center justify-center gap-1 rounded-[14px] bg-accent text-[12px] font-bold text-accent-foreground"
        >
          <Pencil className="h-4 w-4" />
          Edit
        </button>
        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          onClick={() => handleAction(onDelete)}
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
        style={{ touchAction: disabled ? "auto" : "pan-y" }}
      >
    <article className="flex items-center gap-3 py-4">
      <div className="relative shrink-0">
        <div
          className={cn(
            "flex size-12 items-center justify-center rounded-full daily-art",
            bg
          )}
        >
          <Icon className={cn("size-5", color)} />
        </div>
        {expense.pending ? <PendingSyncBadge /> : null}
      </div>

      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-base leading-tight font-bold tracking-tight text-foreground">
            {title}
          </p>
          <span
            className={cn(
              "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold",
              getExpenseTypeBadge(expense.type)
            )}
          >
            {formatExpenseType(expense.type)}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground sm:text-sm">
          {subtitle}
        </p>
      </div>

      <p className="daily-numeric relative shrink-0 text-base text-foreground">
        {formatCurrency(expense.amount)}
      </p>
    </article>
      </div>
    </div>
  );
}
