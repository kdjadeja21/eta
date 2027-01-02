"use client";

import type { CSSProperties, ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useSwipeRow } from "@/hooks/use-swipe-row";
import { cn } from "@/lib/utils";
import "./swipe-row-actions.css";

type SwipeActionTone = "edit" | "delete";

const ACTIONS: Record<SwipeActionTone, { label: string; Icon: typeof Pencil }> =
  {
    edit: { label: "Edit", Icon: Pencil },
    delete: { label: "Delete", Icon: Trash2 },
  };

export interface SwipeRowAction {
  tone: SwipeActionTone;
  onSelect: () => void;
}

interface SwipeRowProps {
  actions: SwipeRowAction[];
  /** Names the row in the action group's accessible label. */
  name: string;
  children: ReactNode;
  disabled?: boolean;
  /** Plays the first-visit hint on this row. */
  hint?: boolean;
  selected?: boolean;
  /** Distance from the row's left edge to its `data-swipe-label` element. */
  leading?: string;
  /** CSS width of each action button, when the default is too narrow. */
  actionWidth?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A row that slides left to reveal its actions. Content opts into the swipe
 * layout with `data-swipe-art`, `-label`, `-title`, `-tag`, `-category`, `-hint`,
 * `-price` and `-trigger` (the element that receives focus when the row closes).
 */
export function SwipeRow({
  actions,
  name,
  children,
  disabled = false,
  hint = false,
  selected = false,
  leading,
  actionWidth,
  className,
  style,
}: SwipeRowProps) {
  const { rowRef, isOpen, close, rowHandlers } = useSwipeRow({
    disabled,
    hint,
  });

  return (
    <div
      ref={rowRef}
      className={cn("swipe-row", className)}
      style={
        {
          ...style,
          "--swipe-count": actions.length,
          ...(leading ? { "--swipe-leading": leading } : null),
          ...(actionWidth ? { "--swipe-key": actionWidth } : null),
        } as CSSProperties
      }
      data-swipe-open={isOpen || undefined}
      data-swipe-disabled={disabled || undefined}
      data-selected={selected || undefined}
      onDragStart={(event) => event.preventDefault()}
      {...rowHandlers}
    >
      <div className="swipe-row-front">
        <div className="swipe-row-content">{children}</div>
        <div
          data-swipe-actions
          className="swipe-row-actions"
          role="group"
          aria-label={`Actions for ${name}`}
          inert={!isOpen}
        >
          {actions.map(({ tone, onSelect }) => {
            const { label, Icon } = ACTIONS[tone];
            return (
              <button
                key={tone}
                type="button"
                data-tone={tone}
                aria-label={`${label} ${name}`}
                className="swipe-action-btn"
                onClick={() => {
                  close();
                  onSelect();
                }}
              >
                <Icon className="size-[21px]" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
