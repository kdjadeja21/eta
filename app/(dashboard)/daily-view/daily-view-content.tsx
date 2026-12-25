"use client";

import dynamic from "next/dynamic";
import {
  startTransition,
  useCallback,
  useEffect,
  useOptimistic,
  useRef,
  useState,
} from "react";
import {
  addDays,
  endOfDay,
  endOfWeek,
  isAfter,
  isSameDay,
  startOfDay,
  startOfWeek,
  subDays,
} from "date-fns";
import {
  countCompletedExpenseFastDaysInWeek,
  EXPENSE_FAST_WEEK_STARTS_ON,
} from "@/lib/expense-fast-utils";
import {
  expenseService,
  type Expense,
  type ExpenseFormData,
} from "@/lib/expense-service";
import {
  showSuccessToast,
  showErrorToast,
} from "@/components/ui/toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
const AddExpenseDialog = dynamic(
  () =>
    import("../dashboard/add-expense-dialog").then((m) => m.AddExpenseDialog),
  { ssr: false },
);
import { AmountPrivacyProvider } from "@/components/amount-privacy";
import { DailyHero } from "./daily-hero";
import { ExpenseList } from "./expense-list";
import { useDaySwipe } from "./use-day-swipe";
import { DailyDesktopLedger } from "./desktop/daily-desktop-ledger";
import { DailySidePanel } from "./desktop/daily-side-panel";
import { useRegisterMobileAddExpense } from "../mobile-add-expense";
import {
  createPendingExpense,
  reduceOptimisticExpenses,
} from "@/hooks/use-optimistic-expenses";

interface DailyViewContentProps {
  userId: string;
  initialAddOpen?: boolean;
}

function calcTrendPercent(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? null : 100;
  }
  return Math.round(((current - previous) / previous) * 100);
}

function isInExpenseFastWeek(date: Date, selectedDate: Date) {
  const weekStart = startOfWeek(selectedDate, {
    weekStartsOn: EXPENSE_FAST_WEEK_STARTS_ON,
  });
  const weekEnd = endOfWeek(selectedDate, {
    weekStartsOn: EXPENSE_FAST_WEEK_STARTS_ON,
  });
  return date >= weekStart && date <= weekEnd;
}

const scrollResetTimers = new Set<number>();

function scrollPageToTop() {
  for (const timer of scrollResetTimers) {
    window.clearTimeout(timer);
  }
  scrollResetTimers.clear();

  const apply = () => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const active = document.activeElement;
  if (active instanceof HTMLElement && active !== document.body) {
    active.blur();
  }

  apply();
  requestAnimationFrame(apply);
  for (const delay of [50, 350]) {
    scrollResetTimers.add(window.setTimeout(apply, delay));
  }
}

export function DailyViewContent({
  userId,
  initialAddOpen = false,
}: DailyViewContentProps) {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [weekExpenses, setWeekExpenses] = useState<Expense[]>([]);
  const [yesterdayTotal, setYesterdayTotal] = useState(0);
  const [optimisticExpenses, applyOptimistic] = useOptimistic(
    expenses,
    reduceOptimisticExpenses,
  );
  const [isLoading, setIsLoading] = useState(true);
  const totalSpent = optimisticExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0,
  );
  const trendPercent = calcTrendPercent(totalSpent, yesterdayTotal);
  const weeklyFastDayCount = countCompletedExpenseFastDaysInWeek(
    weekExpenses,
    selectedDate,
  );

  const [isAddOpen, setIsAddOpen] = useState(initialAddOpen);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [hasOpenedDialog, setHasOpenedDialog] = useState(false);
  if ((isAddOpen || editingExpense) && !hasOpenedDialog) {
    setHasOpenedDialog(true);
  }
  const openAddExpense = useCallback(() => setIsAddOpen(true), []);
  useRegisterMobileAddExpense(openAddExpense);

  const today = new Date();
  const canGoNext = !isSameDay(selectedDate, today);

  const fetchIdRef = useRef(0);
  const fetchDayData = useCallback(async () => {
    const fetchId = ++fetchIdRef.current;
    setIsLoading(true);
    try {
      const dayStart = startOfDay(selectedDate);
      const dayEnd = endOfDay(selectedDate);
      const yesterday = subDays(selectedDate, 1);
      const weekStart = startOfWeek(selectedDate, {
        weekStartsOn: EXPENSE_FAST_WEEK_STARTS_ON,
      });
      const weekEnd = endOfWeek(selectedDate, {
        weekStartsOn: EXPENSE_FAST_WEEK_STARTS_ON,
      });
      const rangeStart = isSameDay(selectedDate, weekStart)
        ? startOfDay(yesterday)
        : weekStart;

      const rangeExpenses = await expenseService.getExpenses(
        userId,
        rangeStart,
        weekEnd,
      );
      const dayExpenses = rangeExpenses.filter(
        (expense) => expense.date >= dayStart && expense.date <= dayEnd,
      );
      const previousDayTotal = rangeExpenses
        .filter((expense) => isSameDay(expense.date, yesterday))
        .reduce((sum, expense) => sum + expense.amount, 0);
      const loadedWeekExpenses = rangeExpenses.filter(
        (expense) => expense.date >= weekStart && expense.date <= weekEnd,
      );

      if (fetchId !== fetchIdRef.current) return;
      setExpenses(dayExpenses);
      setWeekExpenses(loadedWeekExpenses);
      setYesterdayTotal(previousDayTotal);
    } catch (error) {
      console.error("Error fetching daily expenses:", error);
    } finally {
      if (fetchId === fetchIdRef.current) setIsLoading(false);
    }
  }, [selectedDate, userId]);

  useEffect(() => {
    fetchDayData();
  }, [fetchDayData]);

  useEffect(() => {
    if (!initialAddOpen) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("add")) return;
    url.searchParams.delete("add");
    const query = url.searchParams.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${query ? `?${query}` : ""}${url.hash}`,
    );
  }, [initialAddOpen]);

  // Loading starts with the date change so the old day never shows under the new date.
  const changeDate = (date: Date) => {
    setSelectedDate(date);
    setIsLoading(true);
  };

  const goToPrev = () => changeDate(subDays(selectedDate, 1));

  const goToNext = () => {
    if (!canGoNext) return;
    const next = addDays(selectedDate, 1);
    if (isAfter(startOfDay(next), startOfDay(today))) return;
    changeDate(next);
  };

  const { rootRef, slideTo, flush, swipeHandlers } = useDaySwipe({
    canGoNext,
    onPrev: goToPrev,
    onNext: goToNext,
  });

  const goToToday = () => {
    flush();
    changeDate(new Date());
  };

  const handleAddExpense = async (data: ExpenseFormData) => {
    const expenseData = {
      ...data,
      date: data.date ?? selectedDate,
    };
    const pendingExpense = createPendingExpense(expenseData);
    const showsOnSelectedDay = isSameDay(pendingExpense.date, selectedDate);
    const yesterday = subDays(selectedDate, 1);

    startTransition(async () => {
      if (showsOnSelectedDay) {
        applyOptimistic({ type: "add", expense: pendingExpense });
      }
      try {
        const savedExpense = await expenseService.addExpense(userId, expenseData);
        showSuccessToast("Expense added successfully");
        if (showsOnSelectedDay) {
          setExpenses((prev) => [savedExpense, ...prev]);
        }
        if (isInExpenseFastWeek(savedExpense.date, selectedDate)) {
          setWeekExpenses((prev) => [savedExpense, ...prev]);
        }
        if (isSameDay(savedExpense.date, yesterday)) {
          setYesterdayTotal((total) => total + savedExpense.amount);
        }
      } catch (error) {
        console.error("Error adding expense:", error);
        showErrorToast("Failed to add expense");
      }
    });
  };

  const handleUpdateExpense = async (data: ExpenseFormData) => {
    if (!editingExpense?.id) return;
    const id = editingExpense.id;
    const previousExpense = editingExpense;
    const yesterday = subDays(selectedDate, 1);

    startTransition(async () => {
      applyOptimistic({ type: "update", id, patch: data });
      try {
        await expenseService.updateExpense(id, data);
        showSuccessToast("Expense updated successfully");
        setEditingExpense(null);
        setExpenses((prev) =>
          prev
            .map((expense) =>
              expense.id === id ? { ...expense, ...data } : expense,
            )
            .filter((expense) => isSameDay(expense.date, selectedDate)),
        );
        setWeekExpenses((prev) => {
          const nextExpense = { ...previousExpense, ...data };
          const without = prev.filter((expense) => expense.id !== id);
          if (!isInExpenseFastWeek(nextExpense.date, selectedDate)) {
            return without;
          }
          if (prev.some((expense) => expense.id === id)) {
            return prev.map((expense) =>
              expense.id === id ? { ...expense, ...data } : expense,
            );
          }
          return [nextExpense, ...without];
        });
        const wasYesterday = isSameDay(previousExpense.date, yesterday);
        const nowYesterday = isSameDay(data.date ?? previousExpense.date, yesterday);
        if (wasYesterday || nowYesterday) {
          setYesterdayTotal((total) => {
            let next = total;
            if (wasYesterday) next -= previousExpense.amount;
            if (nowYesterday) next += data.amount ?? previousExpense.amount;
            return next;
          });
        }
      } catch (error) {
        console.error("Error updating expense:", error);
        showErrorToast("Failed to update expense");
      }
    });
  };

  const handleDeleteConfirm = () => {
    if (!deletingExpense?.id) return;
    const id = deletingExpense.id;
    setDeletingExpense(null);

    startTransition(async () => {
      applyOptimistic({ type: "delete", ids: [id] });
      try {
        await expenseService.deleteExpense(id);
        showSuccessToast("Expense deleted");
        setExpenses((prev) => prev.filter((expense) => expense.id !== id));
        setWeekExpenses((prev) => prev.filter((expense) => expense.id !== id));
      } catch (error) {
        console.error("Error deleting expense:", error);
        showErrorToast("Failed to delete expense");
      }
    });
  };

  return (
    <AmountPrivacyProvider>
      <div ref={rootRef} className="overflow-x-clip">
        <DailyHero
          selectedDate={selectedDate}
          totalSpent={totalSpent}
          trendPercent={trendPercent}
          weeklyFastDayCount={weeklyFastDayCount}
          isLoading={isLoading}
          canGoNext={canGoNext}
          onPrev={() => slideTo(-1)}
          onNext={() => slideTo(1)}
          onGoToToday={goToToday}
          swipeHandlers={swipeHandlers}
        />

        <div
          data-day-motion
          className="daily-wrap pt-3 pb-4 md:grid md:items-start md:gap-12 md:pt-10 md:pb-16 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <div className="md:hidden">
            <ExpenseList
              expenses={optimisticExpenses}
              selectedDate={selectedDate}
              isLoading={isLoading}
              onEdit={(expense) => setEditingExpense(expense)}
              onDelete={(expense) => setDeletingExpense(expense)}
            />
          </div>

          <div className="hidden min-w-0 md:block">
            <DailyDesktopLedger
              expenses={optimisticExpenses}
              isLoading={isLoading}
              onAdd={() => setIsAddOpen(true)}
              onEdit={(expense) => setEditingExpense(expense)}
              onDelete={(expense) => setDeletingExpense(expense)}
            />
          </div>

          <DailySidePanel
            expenses={optimisticExpenses}
            totalSpent={totalSpent}
            isLoading={isLoading}
          />
        </div>
      </div>

      {hasOpenedDialog && (
        <>
      {/* Add expense dialog */}
      <AddExpenseDialog
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onSubmit={handleAddExpense}
        onClosed={scrollPageToTop}
        userId={userId}
        defaultDate={selectedDate}
      />

      {/* Edit expense dialog */}
      <AddExpenseDialog
        open={!!editingExpense}
        onOpenChange={(open) => { if (!open) setEditingExpense(null); }}
        onSubmit={handleUpdateExpense}
        onClosed={scrollPageToTop}
        expense={editingExpense}
        userId={userId}
        onDelete={(expense) => setDeletingExpense(expense)}
      />
        </>
      )}

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deletingExpense}
        onOpenChange={(open) => { if (!open) setDeletingExpense(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete expense?</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingExpense && (
                <>
                  &ldquo;
                  {deletingExpense.description?.trim() ||
                    deletingExpense.subcategory ||
                    deletingExpense.category}
                  &rdquo; will be permanently removed. This cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AmountPrivacyProvider>
  );
}
