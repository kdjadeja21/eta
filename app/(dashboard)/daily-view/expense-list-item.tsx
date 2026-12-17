"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { format } from "date-fns";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { PendingSyncBadge } from "@/components/pending-sync-icon";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import { cn } from "@/lib/utils";
import { getCategoryIcon } from "@/lib/category-icons";
import { useFormattedCurrency } from "@/lib/currency-utils";
import {
  getExpenseTypeStyle,
  recordCardDarkElevation,
} from "@/lib/expense-type-styles";
import { formatExpenseType } from "@/lib/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  const typeStyle = getExpenseTypeStyle(expense.type);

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
      className="relative overflow-hidden rounded-xl animate-in fade-in slide-in-from-bottom-1 fill-mode-both"
      style={{ animationDelay: `${index * 40}ms`, animationDuration: "300ms" }}
    >
      <div
        ref={actionsRef}
        className="absolute inset-y-0 right-0 flex origin-right gap-2 pl-2 opacity-0 sm:hidden"
        style={{ width: ACTIONS_WIDTH }}
        aria-hidden={!isOpen}
      >
        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          onClick={() => handleAction(onEdit)}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-primary/25 bg-primary/15 text-[12px] font-medium text-primary transition-colors active:bg-primary/25"
        >
          <Pencil className="h-4 w-4" />
          Edit
        </button>
        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          onClick={() => handleAction(onDelete)}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-destructive/25 bg-destructive/15 text-[12px] font-medium text-destructive transition-colors active:bg-destructive/25"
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
        className="relative will-change-transform"
        style={{ touchAction: disabled ? "auto" : "pan-y" }}
      >
    <article
      className={cn(
        "group relative flex items-center gap-3.5 overflow-hidden rounded-xl border border-border/60 border-l-[3px] px-4 py-3.5",
        "shadow-sm transition-[border-color,box-shadow] duration-150 sm:gap-4 sm:p-4",
        recordCardDarkElevation,
        typeStyle.card,
        typeStyle.accent,
        typeStyle.hover
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 opacity-80 transition-opacity duration-150 group-hover:opacity-100",
          typeStyle.tint
        )}
      />

      <div className="relative shrink-0">
        <div
          className={cn(
            "relative flex h-10 w-10 items-center justify-center rounded-lg sm:h-11 sm:w-11",
            bg
          )}
        >
          <Icon className={cn("h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]", color)} />
        </div>
        {expense.pending ? <PendingSyncBadge /> : null}
      </div>

      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[15px] font-medium leading-tight text-foreground sm:text-base">
            {title}
          </p>
          <span
            className={cn(
              "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-medium tracking-wide",
              typeStyle.badge
            )}
          >
            {formatExpenseType(expense.type)}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground sm:text-sm">
          {subtitle}
        </p>
      </div>

      <p className="relative shrink-0 text-[15px] font-semibold tabular-nums text-foreground sm:text-base">
        {formatCurrency(expense.amount)}
      </p>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Expense options"
            className="relative ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem
            disabled={expense.pending}
            onClick={() => onEdit(expense)}
            className="cursor-pointer gap-2"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={expense.pending}
            onClick={() => onDelete(expense)}
            className="cursor-pointer gap-2 text-destructive focus:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </article>
      </div>
    </div>
  );
}
