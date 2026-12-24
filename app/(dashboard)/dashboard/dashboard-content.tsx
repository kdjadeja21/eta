"use client";

import {
  useState,
  useEffect,
  useCallback,
  useOptimistic,
  startTransition,
} from "react";
import type { DateRange } from "react-day-picker";
import { addDays, differenceInCalendarDays, endOfDay, min, startOfDay, subDays } from "date-fns";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { AmountPrivacyProvider } from "@/components/amount-privacy";
import { useCurrency } from "@/components/currency-context";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import {
  showSuccessToast,
  showErrorToast,
  showDeleteToast,
  showLoadingToast,
} from "@/components/ui/toast";
import { formatCurrencyAmount } from "@/lib/currency-utils";
import {
  expenseService,
  type Expense,
  ExpenseFormData,
} from "@/lib/expense-service";
import { exportToCSV, exportToExcel, exportToPDF, formatDate } from "@/lib/utils";
import {
  clearStoredDateRange,
  getDefaultDateRange,
  isDefaultDateRange,
  loadStoredDateRange,
  storeDateRange,
} from "@/lib/dashboard-date-range-storage";
import {
  createPendingExpense,
  reduceOptimisticExpenses,
  type OptimisticExpense,
} from "@/hooks/use-optimistic-expenses";
import { useRegisterMobileAddExpense } from "../mobile-add-expense";
import { AddCashDialog } from "./add-cash-dialog";
import { AddExpenseDialog } from "./add-expense-dialog";
import { Breakdown } from "./breakdown";
import { BulkUploadDialog } from "./bulk-upload-dialog";
import {
  EMPTY_FILTERS,
  filterExpenses,
  periodEnd,
  type FacetKey,
  type Filters,
} from "./dashboard-data";
import { DashboardHero } from "./dashboard-hero";
import { DateRangeDialog } from "./date-range-dialog";
import { Transactions, type StatementFormat } from "./transactions";
import { TrendChart } from "./trend-chart";

export function DashboardContent({ userId }: { userId: string }) {
  return (
    <AmountPrivacyProvider>
      <Dashboard userId={userId} />
    </AmountPrivacyProvider>
  );
}

function Dashboard({ userId }: { userId: string }) {
  const { currency } = useCurrency();
  const [dateRange, setDateRange] = useState<DateRange>(getDefaultDateRange);
  const [isDateRangeReady, setIsDateRangeReady] = useState(false);
  const [hasStoredDateRange, setHasStoredDateRange] = useState(false);

  const [expenses, setExpenses] = useState<OptimisticExpense[]>([]);
  const [optimisticExpenses, applyOptimistic] = useOptimistic(
    expenses,
    reduceOptimisticExpenses,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddCashOpen, setIsAddCashOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteExpenseId, setDeleteExpenseId] = useState<string | null>(null);
  const [bulkDeleteExpenseIds, setBulkDeleteExpenseIds] = useState<string[]>(
    []
  );
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isDateDialogOpen, setIsDateDialogOpen] = useState(false);
  const openAddExpense = useCallback(() => {
    setEditingExpense(null);
    setIsAddExpenseOpen(true);
  }, []);
  useRegisterMobileAddExpense(openAddExpense);

  const service = expenseService;
  const { user } = useUser();
  const fullName = user?.fullName || "";

  // Ranges cover whole days, so the last day keeps its later expenses.
  const from = startOfDay(dateRange.from ?? new Date());
  const to = endOfDay(dateRange.to ?? from);
  const isInPeriod = (date: Date) => date >= from && date <= to;

  useEffect(() => {
    const storedDateRange = loadStoredDateRange(userId);
    const storedCustomRange =
      storedDateRange && !isDefaultDateRange(storedDateRange)
        ? storedDateRange
        : null;

    if (storedCustomRange) {
      setDateRange(storedCustomRange);
    }
    setHasStoredDateRange(Boolean(storedCustomRange));
    setIsDateRangeReady(true);
  }, [userId]);

  useEffect(() => {
    if (!isDateRangeReady) {
      return;
    }

    if (!dateRange.from || !dateRange.to) {
      return;
    }

    if (isDefaultDateRange(dateRange)) {
      clearStoredDateRange(userId);
      setHasStoredDateRange(false);
      return;
    }

    storeDateRange(userId, dateRange);
    setHasStoredDateRange(true);
  }, [userId, dateRange, isDateRangeReady]);

  const handleResetDateRange = () => {
    clearStoredDateRange(userId);
    setHasStoredDateRange(false);
    setDateRange(getDefaultDateRange());
    setFilters(EMPTY_FILTERS);
  };

  useEffect(() => {
    if (!isDateRangeReady || !dateRange.from) {
      return;
    }

    let isStale = false;
    const start = startOfDay(dateRange.from);
    const end = endOfDay(dateRange.to ?? dateRange.from);

    const fetchExpenses = async () => {
      setIsLoading(true);
      try {
        const data = await service.getExpenses(userId, start, end);
        if (!isStale) setExpenses(data);
      } catch (error) {
        console.error("Error fetching expenses:", error);
        if (!isStale) showErrorToast("Error fetching expenses");
      } finally {
        if (!isStale) setIsLoading(false);
      }
    };

    fetchExpenses();
    return () => {
      isStale = true;
    };
  }, [userId, dateRange, service, isDateRangeReady]);

  const selectRange = (nextFrom: Date, nextTo: Date) => {
    setDateRange({ from: nextFrom, to: nextTo });
    setFilters(EMPTY_FILTERS);
  };

  const periodDays = differenceInCalendarDays(to, from) + 1;
  const goToPreviousPeriod = () =>
    selectRange(subDays(from, periodDays), subDays(from, 1));
  const goToNextPeriod = () =>
    selectRange(
      addDays(from, periodDays),
      min([addDays(to, periodDays), endOfDay(new Date())]),
    );

  const selectFacet = (key: FacetKey, value: string) => {
    setFilters({ ...EMPTY_FILTERS, facets: { [key]: [value] } });
    document
      .getElementById("transactions")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDownload = (format: StatementFormat, data: Expense[]) => {
    const fileName = `statements_${formatDate(from, "yyyy-MM-dd")}_to_${formatDate(to, "yyyy-MM-dd")}`;
    // Statements carry real amounts even while they are hidden on screen.
    const statement = {
      data,
      fullName,
      dateRange: { from, to },
      formatCurrency: (amount: number) =>
        formatCurrencyAmount(amount, currency),
    };

    switch (format) {
      case "csv":
        return exportToCSV({ data, fileName: `${fileName}.csv` });
      case "excel":
        return exportToExcel({ ...statement, fileName: `${fileName}.xlsx` });
      case "pdf":
        return exportToPDF({ ...statement, fileName: `${fileName}.pdf` });
      default: {
        const exhaustive: never = format;
        return exhaustive;
      }
    }
  };

  const handleAddExpense = (data: ExpenseFormData) => {
    const pendingExpense = createPendingExpense(data);
    const isInRange = isInPeriod(pendingExpense.date);

    startTransition(async () => {
      if (isInRange) {
        applyOptimistic({ type: "add", expense: pendingExpense });
      }
      try {
        const savedExpense = await service.addExpense(userId, data);
        showSuccessToast("Expense added successfully");
        if (isInRange) {
          setExpenses((prev) => [savedExpense, ...prev]);
        }
      } catch (error) {
        console.error("Error adding expense:", error);
        showErrorToast("Error adding expense");
      }
    });
  };

  const handleUpdateExpense = (id: string, expense: Partial<Expense>) => {
    startTransition(async () => {
      applyOptimistic({ type: "update", id, patch: expense });
      try {
        await service.updateExpense(id, expense);
        setExpenses((prev) =>
          prev
            .map((e) => (e.id === id ? { ...e, ...expense } : e))
            .filter((e) => isInPeriod(e.date)),
        );
        showSuccessToast("Expense updated successfully");
      } catch (error) {
        console.error("Error updating expense:", error);
        showErrorToast("Error updating expense");
      }
    });
  };

  const handleBulkUpload = async (data: any[]) => {
    const loadingToast = showLoadingToast("Creating bulk records...", {
      description: `Adding ${data.length} records to your expenses`,
    });

    try {
      const savedExpenses = await Promise.all(
        data.map((expense) => service.addExpense(userId, expense))
      );
      showSuccessToast("Bulk records added successfully.");
      const inRangeExpenses = savedExpenses.filter((expense) =>
        isInPeriod(expense.date),
      );
      setExpenses((prev) => [...inRangeExpenses, ...prev]);
    } catch (error) {
      console.log("Error adding bulk records:", error);
      showErrorToast("Error adding bulk records.");
    } finally {
      if (loadingToast) {
        toast.dismiss(loadingToast);
      }
    }
  };

  const pendingDeleteIds =
    bulkDeleteExpenseIds.length > 0
      ? bulkDeleteExpenseIds
      : deleteExpenseId
      ? [deleteExpenseId]
      : [];

  const isBulkDelete = bulkDeleteExpenseIds.length > 0;
  const pendingDeleteCount = pendingDeleteIds.length;

  const confirmDeleteExpense = () => {
    if (pendingDeleteIds.length === 0) return;

    const idsToDelete = [...pendingDeleteIds];
    const bulk = isBulkDelete;

    setIsDeleteDialogOpen(false);
    setDeleteExpenseId(null);
    setBulkDeleteExpenseIds([]);

    startTransition(async () => {
      applyOptimistic({ type: "delete", ids: idsToDelete });
      try {
        if (idsToDelete.length === 1 && !bulk) {
          await service.deleteExpense(idsToDelete[0]);
        } else {
          await service.deleteExpenses(idsToDelete);
        }

        showDeleteToast(
          idsToDelete.length === 1
            ? "Expense Record deleted successfully"
            : `${idsToDelete.length} expense records deleted successfully`
        );
        setExpenses((prev) => prev.filter((e) => !idsToDelete.includes(e.id)));
      } catch (error) {
        showErrorToast(
          idsToDelete.length === 1
            ? "Error deleting expense"
            : "Error deleting selected expenses"
        );
      }
    });
  };

  const handleBulkDeleteRequest = (selectedExpenses: Expense[]) => {
    if (selectedExpenses.length === 0) {
      return;
    }

    setDeleteExpenseId(null);
    setBulkDeleteExpenseIds(selectedExpenses.map((expense) => expense.id));
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteDialogOpenChange = (open: boolean) => {
    setIsDeleteDialogOpen(open);

    if (!open) {
      setDeleteExpenseId(null);
      setBulkDeleteExpenseIds([]);
    }
  };

  const deleteDialogTitle = isBulkDelete
    ? "Confirm Bulk Deletion"
    : "Confirm Deletion";
  const deleteDialogDescription =
    pendingDeleteCount > 1
      ? `Are you sure you want to delete these ${pendingDeleteCount} expenses? This action cannot be undone.`
      : "Are you sure you want to delete this expense? This action cannot be undone.";
  const deleteButtonLabel =
    pendingDeleteCount > 1
      ? `Delete ${pendingDeleteCount} expenses`
      : "Delete";

  return (
    <>
      <DashboardHero
        expenses={optimisticExpenses}
        from={from}
        to={to}
        isLoading={isLoading}
        canReset={hasStoredDateRange}
        canGoNext={to < endOfDay(new Date())}
        onPickDates={() => setIsDateDialogOpen(true)}
        onPrev={goToPreviousPeriod}
        onNext={goToNextPeriod}
        onReset={handleResetDateRange}
      />

      <div className="daily-wrap pt-4 pb-6 md:pt-8 md:pb-16">
        {isLoading ? (
          <div className="h-64 animate-pulse rounded-2xl bg-muted" />
        ) : (
          <div className="grid gap-4 border-b pb-4 md:grid-cols-[57%_43%] md:gap-0 md:pb-8">
            <div className="min-w-0 md:pr-6 lg:pr-12">
              <TrendChart
                expenses={filterExpenses(optimisticExpenses, filters)}
                from={from}
                to={periodEnd(optimisticExpenses, from, to)}
              />
            </div>
            <div className="min-w-0 max-md:border-t max-md:pt-4 md:border-l md:pl-6 lg:pl-12">
              <Breakdown expenses={optimisticExpenses} onSelect={selectFacet} />
            </div>
          </div>
        )}

        <div id="transactions">
          <Transactions
            expenses={optimisticExpenses}
            filters={filters}
            onFiltersChange={setFilters}
            isLoading={isLoading}
            onAdd={openAddExpense}
            onImport={() => setIsBulkUploadOpen(true)}
            onEdit={(expense) => {
              setEditingExpense(expense);
              setIsAddExpenseOpen(true);
            }}
            onDelete={(expense) => {
              setBulkDeleteExpenseIds([]);
              setDeleteExpenseId(expense.id);
              setIsDeleteDialogOpen(true);
            }}
            onBulkDelete={handleBulkDeleteRequest}
            onDownload={handleDownload}
          />
        </div>
      </div>

      <DateRangeDialog
        open={isDateDialogOpen}
        onOpenChange={setIsDateDialogOpen}
        from={from}
        to={to}
        onApply={(nextFrom, nextTo) => {
          selectRange(nextFrom, nextTo);
          setIsDateDialogOpen(false);
        }}
      />

      <AddCashDialog
        open={isAddCashOpen}
        onOpenChange={setIsAddCashOpen}
        onCashAdded={() => {
          showSuccessToast("Cash added successfully");
        }}
        onClose={() => setIsAddCashOpen(false)}
      />

      <AddExpenseDialog
        open={isAddExpenseOpen}
        onOpenChange={setIsAddExpenseOpen}
        onSubmit={async (data) => {
          if (editingExpense) {
            await handleUpdateExpense(editingExpense.id!, data);
          } else {
            await handleAddExpense(data);
          }
        }}
        expense={editingExpense}
        userId={userId}
        onDelete={(expense) => {
          setDeleteExpenseId(expense.id);
          setIsDeleteDialogOpen(true);
        }}
      />

      <BulkUploadDialog
        open={isBulkUploadOpen}
        onOpenChange={setIsBulkUploadOpen}
        onSubmit={handleBulkUpload}
      />

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={handleDeleteDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleteDialogTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteDialogDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              className="cursor-pointer"
              variant="outline"
              onClick={() => handleDeleteDialogOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              className="cursor-pointer"
              variant="destructive"
              onClick={confirmDeleteExpense}
            >
              {deleteButtonLabel}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
