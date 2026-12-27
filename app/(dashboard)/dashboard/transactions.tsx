"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { format } from "date-fns";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { PendingSyncIcon } from "@/components/pending-sync-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { OptimisticExpense } from "@/hooks/use-optimistic-expenses";
import {
  markSwipeActionsHintSeen,
  useSwipeActionsHint,
} from "@/hooks/use-swipe-actions-hint";
import { getCategoryIcon } from "@/lib/category-icons";
import { useFormattedCurrency } from "@/lib/currency-utils";
import { getExpenseTypeBadge } from "@/lib/expense-type-styles";
import { formatExpenseType } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  countActiveFilters,
  EMPTY_FILTERS,
  expenseTitle,
  FACETS,
  facetLabel,
  filterExpenses,
  sortExpenses,
  sumAmounts,
  type Filters,
  type Sort,
  type SortKey,
} from "./dashboard-data";
import { FilterDialog } from "./filter-dialog";

const PAGE_SIZES = [5, 10, 20, 30, 40, 50];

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

export type StatementFormat = "csv" | "excel" | "pdf";

const STATEMENT_FORMATS: { format: StatementFormat; label: string }[] = [
  { format: "excel", label: "Download as Excel" },
  { format: "pdf", label: "Download as PDF" },
  { format: "csv", label: "Download as CSV" },
];

const COLUMNS: { key: SortKey; label: string; className: string }[] = [
  { key: "description", label: "Description", className: "w-auto" },
  { key: "date", label: "Date", className: "w-[11%] max-[740px]:hidden" },
  { key: "category", label: "Category", className: "w-[18%] max-[900px]:hidden" },
  { key: "paidBy", label: "Payment", className: "w-[16%] max-[740px]:hidden" },
  { key: "type", label: "Type", className: "w-[10%] max-[530px]:hidden" },
  { key: "amount", label: "Amount", className: "w-[14%] max-[740px]:w-[27%]" },
];

const cellClass = (key: SortKey) =>
  cn(
    "border-b px-1.5 py-3 text-left break-words",
    key === "amount" && "text-right",
    COLUMNS.find((column) => column.key === key)!.className,
  );

const controlClass =
  "flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition-colors hover:bg-muted disabled:cursor-default disabled:opacity-40";

const pageButtonClass =
  "flex size-9 cursor-pointer items-center justify-center rounded-full hover:bg-muted disabled:cursor-default disabled:opacity-40";

interface TransactionsProps {
  expenses: OptimisticExpense[];
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  isLoading: boolean;
  onAdd: () => void;
  onImport: () => void;
  onEdit: (expense: OptimisticExpense) => void;
  onDelete: (expense: OptimisticExpense) => void;
  onBulkDelete: (expenses: OptimisticExpense[]) => void;
  onDownload: (format: StatementFormat, expenses: OptimisticExpense[]) => void;
}

export function Transactions({
  expenses,
  filters,
  onFiltersChange,
  isLoading,
  onAdd,
  onImport,
  onEdit,
  onDelete,
  onBulkDelete,
  onDownload,
}: TransactionsProps) {
  const formatCurrency = useFormattedCurrency();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "date", ascending: false });
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // A selection must never include rows the user can no longer see.
  useEffect(() => {
    setChecked(new Set());
    setPageIndex(0);
  }, [query, filters]);

  const rows = sortExpenses(filterExpenses(expenses, filters, query), sort);
  const selected = rows.filter((row) => checked.has(row.id) && !row.pending);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(pageIndex, pageCount - 1);
  const visible = rows.slice(page * pageSize, (page + 1) * pageSize);
  const selectable = visible.filter((row) => !row.pending);
  const allChecked =
    selectable.length > 0 && selectable.every((row) => checked.has(row.id));
  const someChecked = selectable.some((row) => checked.has(row.id));
  const activeFilters = countActiveFilters(filters);

  const setRows = (ids: string[], on: boolean) => {
    setChecked((current) => {
      const next = new Set(current);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  const sortBy = (key: SortKey) => {
    setSort((current) => ({
      key,
      ascending:
        current.key === key
          ? !current.ascending
          : key !== "date" && key !== "amount",
    }));
    setPageIndex(0);
  };

  const removeFacet = (key: (typeof FACETS)[number]["key"], value: string) => {
    onFiltersChange({
      ...filters,
      facets: {
        ...filters.facets,
        [key]: filters.facets[key]?.filter((item) => item !== value),
      },
    });
  };

  return (
    <section className="min-w-0 pt-5 md:pt-7">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="daily-display text-2xl md:text-3xl">Transactions</h2>
        <span className="min-w-7 rounded-[9px] bg-muted px-2 py-0.5 text-center text-sm font-bold text-muted-foreground">
          {rows.length}
        </span>
        {rows.length > 0 && (
          <p className="w-full text-xs text-muted-foreground md:hidden">
            Swipe left to edit or delete
          </p>
        )}
        <div className="flex items-center gap-2 max-md:w-full md:ml-auto">
          <label className="flex h-10 min-w-0 items-center gap-2 rounded-xl border pl-3 text-muted-foreground max-md:flex-1 md:w-48">
            <Search className="size-4 shrink-0" aria-hidden />
            <input
              type="search"
              aria-label="Search transactions"
              placeholder="Search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-full w-full min-w-0 bg-transparent pr-2 text-base text-foreground outline-none md:text-sm"
            />
          </label>
          <button
            type="button"
            aria-label="Filters"
            title="Filters"
            onClick={() => setIsFilterOpen(true)}
            className={cn(
              controlClass,
              activeFilters > 0 && "border-transparent bg-accent text-accent-foreground",
            )}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            <span className="max-sm:hidden">Filters</span>
            {activeFilters > 0 && activeFilters}
          </button>
          <button
            type="button"
            aria-label="Upload bulk records"
            title="Upload bulk records"
            onClick={onImport}
            className={controlClass}
          >
            <Upload className="size-4" aria-hidden />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Download statement"
              title="Download statement"
              disabled={rows.length === 0}
              className={controlClass}
            >
              <Download className="size-4" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {STATEMENT_FORMATS.map(({ format: fileFormat, label }) => (
                <DropdownMenuItem
                  key={fileFormat}
                  className="cursor-pointer"
                  onClick={() =>
                    onDownload(fileFormat, selected.length ? selected : rows)
                  }
                >
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type="button"
            onClick={onAdd}
            className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110 max-md:hidden"
          >
            <Plus className="size-4" aria-hidden />
            Add expense
          </button>
        </div>
      </div>

      {(activeFilters > 0 || query || selected.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {FACETS.flatMap(({ key }) =>
            (filters.facets[key] ?? []).map((value) => (
              <Chip
                key={`${key}-${value}`}
                label={facetLabel(key, value)}
                onRemove={() => removeFacet(key, value)}
              />
            )),
          )}
          {(filters.min || filters.max) && (
            <Chip
              label={`Amount ${filters.min || "0"} – ${filters.max || "any"}`}
              onRemove={() => onFiltersChange({ ...filters, min: "", max: "" })}
            />
          )}
          {(activeFilters > 0 || query) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                onFiltersChange(EMPTY_FILTERS);
              }}
              className="min-h-8 cursor-pointer px-1 font-bold text-primary"
            >
              Clear filters
            </button>
          )}
          {selected.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setChecked(new Set())}
                className="flex min-h-8 cursor-pointer items-center gap-1 px-1 font-bold text-primary"
              >
                {selected.length} selected
                <X className="size-3.5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => onBulkDelete(selected)}
                className="flex min-h-8 cursor-pointer items-center gap-1.5 px-1 font-bold text-destructive"
              >
                <Trash2 className="size-3.5" aria-hidden />
                Delete selected
              </button>
            </>
          )}
          <b className="daily-numeric ml-auto">
            {formatCurrency(sumAmounts(selected.length ? selected : rows))}
          </b>
        </div>
      )}

      {isLoading ? (
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex min-h-44 items-center justify-center gap-3 text-muted-foreground">
          <Search className="size-6" aria-hidden />
          {expenses.length === 0
            ? "No expenses in this period"
            : "No matching transactions"}
        </div>
      ) : (
        <>
          <div className="mt-3 md:hidden">
            <div className="flex items-center gap-2 border-b py-2 text-sm text-muted-foreground">
              <Checkbox
                label="Select all rows on this page"
                checked={allChecked}
                indeterminate={someChecked && !allChecked}
                onChange={(on) =>
                  setRows(
                    selectable.map((row) => row.id),
                    on,
                  )
                }
              />
              {(
                [
                  { key: "description", label: "Description" },
                  { key: "amount", label: "Amount" },
                ] as const
              ).map(({ key, label }) => {
                const isSorted = sort.key === key;
                const Icon = !isSorted
                  ? ArrowUpDown
                  : sort.ascending
                    ? ArrowUp
                    : ArrowDown;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => sortBy(key)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 hover:text-primary",
                      key === "amount" && "ml-auto",
                    )}
                  >
                    {label}
                    <Icon
                      className={cn(
                        "size-3.5 shrink-0",
                        isSorted ? "text-primary" : "opacity-60",
                      )}
                      aria-hidden
                    />
                  </button>
                );
              })}
            </div>
            {visible.map((row, index) => (
              <MobileRow
                key={row.id}
                expense={row}
                index={index}
                checked={checked.has(row.id)}
                onCheck={(on) => setRows([row.id], on)}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>

          <table className="mt-3 hidden w-full table-fixed border-collapse text-sm md:table">
            <thead>
              <tr className="text-muted-foreground">
                <th className="w-8 border-b text-left">
                  <Checkbox
                    label="Select all rows on this page"
                    checked={allChecked}
                    indeterminate={someChecked && !allChecked}
                    onChange={(on) =>
                      setRows(
                        selectable.map((row) => row.id),
                        on,
                      )
                    }
                  />
                </th>
                {COLUMNS.map(({ key, label }) => {
                  const isSorted = sort.key === key;
                  const Icon = !isSorted
                    ? ArrowUpDown
                    : sort.ascending
                      ? ArrowUp
                      : ArrowDown;
                  return (
                    <th
                      key={key}
                      scope="col"
                      aria-sort={
                        isSorted
                          ? sort.ascending
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className={cn(cellClass(key), "font-normal")}
                    >
                      <button
                        type="button"
                        onClick={() => sortBy(key)}
                        className="inline-flex cursor-pointer items-center gap-1.5 hover:text-primary"
                      >
                        {label}
                        <Icon
                          className={cn(
                            "size-3.5 shrink-0",
                            isSorted ? "text-primary" : "opacity-60",
                          )}
                          aria-hidden
                        />
                      </button>
                    </th>
                  );
                })}
                <th className="w-9 border-b">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <Row
                  key={row.id}
                  expense={row}
                  checked={checked.has(row.id)}
                  onCheck={(on) => setRows([row.id], on)}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </tbody>
          </table>

          <div className="flex flex-wrap items-center gap-2 pt-4 text-sm text-muted-foreground">
            <DropdownMenu>
              <DropdownMenuTrigger className="flex min-h-9 cursor-pointer items-center gap-1.5 font-bold text-primary">
                {pageSize} per page
                <ChevronDown className="size-4" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {PAGE_SIZES.map((size) => (
                  <DropdownMenuItem
                    key={size}
                    className="cursor-pointer"
                    onClick={() => {
                      setPageSize(size);
                      setPageIndex(0);
                    }}
                  >
                    {size}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <span className="ml-auto">
              {page * pageSize + 1}–{page * pageSize + visible.length} of{" "}
              {rows.length}
            </span>
            <div className="flex">
              <button
                type="button"
                aria-label="First page"
                disabled={page === 0}
                onClick={() => setPageIndex(0)}
                className={cn(pageButtonClass, "max-sm:hidden")}
              >
                <ChevronsLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Previous page"
                disabled={page === 0}
                onClick={() => setPageIndex(page - 1)}
                className={pageButtonClass}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={page === pageCount - 1}
                onClick={() => setPageIndex(page + 1)}
                className={pageButtonClass}
              >
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Last page"
                disabled={page === pageCount - 1}
                onClick={() => setPageIndex(pageCount - 1)}
                className={cn(pageButtonClass, "max-sm:hidden")}
              >
                <ChevronsRight className="size-4" />
              </button>
            </div>
          </div>
        </>
      )}

      <FilterDialog
        open={isFilterOpen}
        onOpenChange={setIsFilterOpen}
        expenses={expenses}
        filters={filters}
        onApply={(next) => {
          onFiltersChange(next);
          setIsFilterOpen(false);
        }}
      />
    </section>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className="flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md bg-accent px-2.5 font-bold text-accent-foreground"
    >
      {label}
      <X className="size-3.5" aria-hidden />
    </button>
  );
}

function Checkbox({
  label,
  checked,
  indeterminate = false,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      ref={(node) => {
        if (node) node.indeterminate = indeterminate;
      }}
      onChange={(event) => onChange(event.target.checked)}
      className="size-4 cursor-pointer align-middle accent-[var(--primary)]"
    />
  );
}

function Row({
  expense,
  checked,
  onCheck,
  onEdit,
  onDelete,
}: {
  expense: OptimisticExpense;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  onEdit: (expense: OptimisticExpense) => void;
  onDelete: (expense: OptimisticExpense) => void;
}) {
  const formatCurrency = useFormattedCurrency();
  const { icon: Icon, bg, color } = getCategoryIcon(expense.category);
  const title = expenseTitle(expense);
  const date = format(expense.date, "d MMM");
  const tags = expense.tags?.filter(Boolean).join(", ");

  return (
    <tr className={cn("hover:bg-muted/50", checked && "bg-muted")}>
      <td className="border-b">
        <Checkbox
          label={`Select ${title}`}
          checked={checked}
          disabled={expense.pending}
          onChange={onCheck}
        />
      </td>
      <td className={cellClass("description")}>
        <button
          type="button"
          disabled={expense.pending}
          onClick={() => onEdit(expense)}
          className="flex w-full cursor-pointer items-center gap-3 text-left max-sm:gap-2"
        >
          <span
            className={cn(
              "daily-art flex size-11 shrink-0 items-center justify-center rounded-full max-sm:size-9",
              bg,
            )}
          >
            <Icon className={cn("size-5", color)} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-2 text-base font-bold max-sm:text-sm">
              <span className="min-w-0 break-words">{title}</span>
              {expense.pending && <PendingSyncIcon />}
            </span>
            {tags && (
              <small className="block text-muted-foreground">{tags}</small>
            )}
            <small className="hidden text-muted-foreground max-[740px]:block">
              {date} · {expense.paidBy}
            </small>
          </span>
        </button>
      </td>
      <td className={cellClass("date")}>{date}</td>
      <td className={cellClass("category")}>
        {expense.category}
        {expense.subcategory && (
          <small className="block text-muted-foreground">
            {expense.subcategory}
          </small>
        )}
      </td>
      <td className={cellClass("paidBy")}>{expense.paidBy}</td>
      <td className={cellClass("type")}>
        <span
          className={cn(
            "rounded-md px-2 py-0.5 text-xs font-bold whitespace-nowrap",
            getExpenseTypeBadge(expense.type),
          )}
        >
          {formatExpenseType(expense.type)}
        </span>
      </td>
      <td className={cellClass("amount")}>
        <b className="daily-numeric text-base max-sm:text-sm">
          {formatCurrency(expense.amount)}
        </b>
      </td>
      <td className="border-b text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${title}`}
            disabled={expense.pending}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <MoreHorizontal className="size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem
              className="cursor-pointer gap-2"
              onClick={() => onEdit(expense)}
            >
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer gap-2 text-destructive focus:text-destructive"
              onClick={() => onDelete(expense)}
            >
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}

function MobileRow({
  expense,
  index,
  checked,
  onCheck,
  onEdit,
  onDelete,
}: {
  expense: OptimisticExpense;
  index: number;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  onEdit: (expense: OptimisticExpense) => void;
  onDelete: (expense: OptimisticExpense) => void;
}) {
  const formatCurrency = useFormattedCurrency();
  const { icon: Icon, bg, color } = getCategoryIcon(expense.category);
  const title = expenseTitle(expense);
  const date = format(expense.date, "d MMM");
  const tags = expense.tags?.filter(Boolean).join(", ");
  const slideRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<SwipeState | null>(null);
  const offsetRef = useRef(0);
  const suppressClickRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const disabled = Boolean(expense.pending);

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
    suppressClickRef.current = false;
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

  const handleAction = (action: (expense: OptimisticExpense) => void) => {
    snapTo(false);
    action(expense);
  };

  const handleContentClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (isOpen) {
      snapTo(false);
      return;
    }
    if (!disabled) onEdit(expense);
  };

  return (
    <div className="relative overflow-hidden border-b">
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
        className={cn(
          "relative will-change-transform",
          checked ? "bg-muted" : "bg-background",
        )}
        style={{ touchAction: disabled ? "auto" : "pan-y" }}
      >
        <div className="flex items-center gap-2 py-3">
          <Checkbox
            label={`Select ${title}`}
            checked={checked}
            disabled={disabled}
            onChange={onCheck}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={handleContentClick}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
          >
            <span
              className={cn(
                "daily-art flex size-9 shrink-0 items-center justify-center rounded-full",
                bg,
              )}
            >
              <Icon className={cn("size-5", color)} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm font-bold">
                <span className="min-w-0 break-words">{title}</span>
                {expense.pending && <PendingSyncIcon />}
              </span>
              {tags && (
                <small className="block text-muted-foreground">{tags}</small>
              )}
              <small className="block text-muted-foreground">
                {date} · {expense.paidBy}
              </small>
            </span>
            <b className="daily-numeric shrink-0 text-sm">
              {formatCurrency(expense.amount)}
            </b>
          </button>
        </div>
      </div>
    </div>
  );
}
