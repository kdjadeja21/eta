"use client";

import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useOptimistic,
  startTransition,
} from "react";
import type { DateRange } from "react-day-picker";
import { DateRangePicker } from "@/components/date-range-picker";
import { StatsCards } from "./stats-cards";
import { Button } from "@/components/ui/button";
import { PlusIcon, RotateCcw } from "lucide-react";
import { AddExpenseDialog } from "./add-expense-dialog";
import {
  expenseService,
  type Expense,
  ExpenseFormData,
} from "@/lib/expense-service";
import { formatDate, cn } from "@/lib/utils";
import {
  clearStoredDateRange,
  getDefaultDateRange,
  isDefaultDateRange,
  loadStoredDateRange,
  storeDateRange,
} from "@/lib/dashboard-date-range-storage";
import { DataTable } from "@/components/ui/data-table/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { PencilIcon, TrashIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { set, uniq } from "lodash";
import { AddCashDialog } from "./add-cash-dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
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
  showWarningToast,
  showInfoToast,
  showLoadingToast,
} from "@/components/ui/toast";
import { toast } from "sonner";
import AreaChart from "@/components/ui/area-chart";
import { Card } from "@/components/ui/card";
import { BulkUploadDialog } from "./bulk-upload-dialog";
import { ExpensePieChart } from "./widgets/expense-pie-chart";
import { ExpenseType, formatExpenseType } from "@/lib/types";
import { useUser } from "@clerk/nextjs";
import { useFormattedCurrency } from "@/lib/currency-utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useRegisterMobileAddExpense } from "../mobile-add-expense";
import { PendingSyncIcon } from "@/components/pending-sync-icon";
import {
  createPendingExpense,
  reduceOptimisticExpenses,
  type OptimisticExpense,
} from "@/hooks/use-optimistic-expenses";

// Extend the TableMeta type to include onEdit and onDelete
interface CustomTableMeta {
  onEdit?: (expense: Expense) => void;
  onDelete?: (id: string) => void;
  fullName: string;
  dateRange: DateRange;
  formatCurrency?: (amount: number) => string;
}

declare module "@tanstack/react-table" {
  interface TableMeta<TData> extends CustomTableMeta {}
}

const getTypeColor = (type: ExpenseType) => {
  switch (type) {
    case ExpenseType.Need:
      return "bg-green-500 hover:bg-green-600";
    case ExpenseType.Want:
      return "bg-blue-500 hover:bg-blue-600";
    case ExpenseType.NotSure:
      return "bg-yellow-500 hover:bg-yellow-600";
    default:
      return "bg-gray-500 hover:bg-gray-600";
  }
};

export type ExpenseColumn = ColumnDef<OptimisticExpense>;

export const columns: ExpenseColumn[] = [
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }: { row: { original: OptimisticExpense } }) =>
      formatDate(row.original.date, "MMM dd, yyyy"),
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row, table }: { row: { original: OptimisticExpense }; table: any }) =>
      table.options.meta?.formatCurrency?.(row.original.amount) ??
      String(row.original.amount),
  },
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }: { row: { original: OptimisticExpense } }) => (
      <div className="flex items-center gap-2">
        <span className="truncate">{row.original.description}</span>
        {row.original.pending ? <PendingSyncIcon /> : null}
      </div>
    ),
  },
  {
    accessorKey: "paidBy",
    header: "Payment Method",
  },
  {
    accessorKey: "category",
    header: "Category",
  },
  {
    accessorKey: "subcategory",
    header: "Sub Category",
  },
  {
    accessorKey: "tags",
    header: "Tags",
    cell: ({ row }: { row: { original: OptimisticExpense } }) => (
      <div className="flex flex-wrap gap-1">
        {row.original.tags &&
          row.original.tags.map((tag: string) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
      </div>
    ),
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }: { row: { original: OptimisticExpense } }) => (
      <Badge
        className={cn(
          "text-white dark:text-black",
          getTypeColor(row.original.type)
        )}
      >
        {formatExpenseType(row.original.type)}
      </Badge>
    ),
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row, table }: { row: { original: OptimisticExpense }; table: any }) => (
      <div className="flex gap-2">
        <Button
          className="cursor-pointer"
          size="icon"
          variant="ghost"
          disabled={row.original.pending}
          onClick={() => table.options.meta?.onEdit?.(row.original)}
          aria-label="Edit"
        >
          <PencilIcon className="w-4 h-4" />
        </Button>
        <Button
          className="cursor-pointer"
          size="icon"
          variant="ghost"
          disabled={row.original.pending}
          onClick={() => table.options.meta?.onDelete?.(row.original.id)}
          aria-label="Delete"
        >
          <TrashIcon className="w-4 h-4" />
        </Button>
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
];

const isValidType = (v: string): v is ExpenseType =>
  Object.values(ExpenseType).includes(v as ExpenseType);

export function DashboardContent({ userId }: { userId: string }) {
  const formatCurrency = useFormattedCurrency();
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
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteExpenseId, setDeleteExpenseId] = useState<string | null>(null);
  const [bulkDeleteExpenseIds, setBulkDeleteExpenseIds] = useState<string[]>(
    []
  );
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [bulkDeleteResetKey, setBulkDeleteResetKey] = useState(0);
  const openAddExpense = useCallback(() => {
    setEditingExpense(null);
    setIsAddExpenseOpen(true);
  }, []);
  useRegisterMobileAddExpense(openAddExpense);

  const service = expenseService;
  const { user } = useUser();
  const fullName = user?.fullName || "";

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
  };

  useEffect(() => {
    if (!isDateRangeReady) {
      return;
    }

    const fetchExpenses = async () => {
      setRefreshKey((prev) => prev + 1);
      setIsLoading(true);
      try {
        if (dateRange?.from && dateRange?.to) {
          const data = await service.getExpenses(
            userId,
            dateRange.from,
            dateRange.to
          );
          setExpenses(data);
        } else {
          const data = await service.getExpenses(userId);
          setExpenses(data);
        }
      } catch (error) {
        showErrorToast("Error fetching expenses");
      } finally {
        setIsLoading(false);
      }
    };

    fetchExpenses();
  }, [userId, dateRange, service, isDateRangeReady]);

  const handleAddExpense = (data: ExpenseFormData) => {
    const pendingExpense = createPendingExpense(data);
    const isInRange =
      !dateRange.from ||
      !dateRange.to ||
      (pendingExpense.date >= dateRange.from &&
        pendingExpense.date <= dateRange.to);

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
        setRefreshKey((prev) => prev + 1);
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
          prev.map((e) => (e.id === id ? { ...e, ...expense } : e))
        );
        showSuccessToast("Expense updated successfully");
        setRefreshKey((prev) => prev + 1);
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
      const inRangeExpenses = savedExpenses.filter((expense) => {
        if (!dateRange.from || !dateRange.to) return true;
        return (
          expense.date >= dateRange.from && expense.date <= dateRange.to
        );
      });
      setExpenses((prev) => [...inRangeExpenses, ...prev]);
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      console.log("Error adding bulk records:", error);
      showErrorToast("Error adding bulk records.");
    } finally {
      if (loadingToast) {
        toast.dismiss(loadingToast);
      }
    }
  };

  const amountBounds = useMemo(() => {
    if (optimisticExpenses.length === 0) {
      return { min: 0, max: 0 };
    }

    const amounts = optimisticExpenses.map((expense) => expense.amount);
    return {
      min: Math.min(...amounts),
      max: Math.max(...amounts),
    };
  }, [optimisticExpenses]);

  const filterOptions = [
    {
      columnKey: "paidBy",
      label: "Payment Method",
      options: uniq(optimisticExpenses.map((e) => e.paidBy)).filter(
        (v): v is string => typeof v === "string"
      ),
    },
    {
      columnKey: "category",
      label: "Category",
      options: uniq(optimisticExpenses.map((e) => e.category)).filter(
        (v): v is string => typeof v === "string"
      ),
    },
    {
      columnKey: "subcategory",
      label: "Sub Category",
      options: uniq(optimisticExpenses.map((e) => e.subcategory)).filter(
        (v): v is string => typeof v === "string"
      ),
    },
    {
      columnKey: "tags",
      label: "Tags",
      options: uniq(optimisticExpenses.flatMap((e) => e.tags)).filter(
        (v): v is string => typeof v === "string"
      ),
    },
    {
      columnKey: "type",
      label: "Type",
      options: uniq(optimisticExpenses.map((e) => e.type)).filter((v): v is ExpenseType =>
        isValidType(v)
      ),
    },
    {
      columnKey: "amount",
      label: "Amount Range",
      type: "range" as const,
      rangeMin: amountBounds.min,
      rangeMax: amountBounds.max,
    },
  ];

  const filteredExpenses = useMemo(() => {
    return optimisticExpenses.filter((expense) => {
      const matchesFilters = Object.entries(filters).every(([key, value]) => {
        if (key === "amount") {
          const [minValue, maxValue] = value.split(",");
          const min = minValue ? Number(minValue) : undefined;
          const max = maxValue ? Number(maxValue) : undefined;

          if (min !== undefined && !Number.isNaN(min) && expense.amount < min) {
            return false;
          }

          if (max !== undefined && !Number.isNaN(max) && expense.amount > max) {
            return false;
          }

          return true;
        }

        const field = expense[key as keyof Expense];
        const selectedValues = value.split(",");
        if (Array.isArray(field)) {
          return selectedValues.some((val) => field.includes(val));
        }
        return selectedValues.includes(String(field));
      });

      const matchesSearch = searchQuery
        ? expense.description?.toLowerCase().includes(searchQuery.toLowerCase())
        : true;

      return matchesFilters && matchesSearch;
    });
  }, [optimisticExpenses, filters, searchQuery]);

  useEffect(() => {
    const total = optimisticExpenses.reduce(
      (sum, expense) => sum + expense.amount,
      0,
    );
    setTotalExpenses(total);
  }, [optimisticExpenses]);

  const cashWithdrawals = optimisticExpenses
    .filter((e) => e.category === "Cash Withdrawal")
    .reduce((sum, e) => sum + e.amount, 0);

  const cashExpenses = optimisticExpenses
    .filter((e) => e.paidBy === "Cash")
    .reduce((sum, e) => sum + e.amount, 0);

  const onHandCash = cashWithdrawals - cashExpenses;

  // Define meta for table options
  const tableMeta = {
    onEdit: (expense: Expense) => {
      setEditingExpense(expense); // Set the selected expense for editing
      setIsAddExpenseOpen(true); // Open the AddExpenseDialog
    },
    onDelete: (id: string) => {
      setBulkDeleteExpenseIds([]);
      setDeleteExpenseId(id); // Set the ID of the expense to delete
      setIsDeleteDialogOpen(true); // Open the delete confirmation dialog
    },
    fullName,
    dateRange,
    formatCurrency,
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
        setRefreshKey((prev) => prev + 1);
        if (bulk) {
          setBulkDeleteResetKey((prev) => prev + 1);
        }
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

  // Remove the useEffect for chart data and replace with useMemo
  const chartData = useMemo(() => {
    const groupedData = filteredExpenses.reduce((acc, expense) => {
      const date = formatDate(expense.date, "yyyy-MM-dd");
      acc[date] = (acc[date] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    const data = Object.entries(groupedData).map(([name, value]) => ({
      name,
      value,
    }));

    return data.sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredExpenses]);

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
          <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
            <DateRangePicker
              dateRange={dateRange}
              onDateRangeChange={(range) => range && setDateRange(range)}
              className="min-w-0 flex-1 cursor-pointer sm:flex-none"
            />
            {hasStoredDateRange ? (
              <Button
                type="button"
                variant="outline"
                aria-label="Reset date range"
                title="Reset to this month"
                className="h-9 w-9 shrink-0 cursor-pointer px-0 hover:bg-accent hover:text-accent-foreground sm:w-auto sm:px-3"
                onClick={handleResetDateRange}
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
            ) : null}
          </div>
          <div className="grid w-full grid-cols-2 gap-4 sm:flex sm:w-auto">
            <Button
              className="w-full cursor-pointer sm:w-auto"
              onClick={openAddExpense}
              aria-label="Add Expense"
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">Add Expense</span>
            </Button>
            <Button
              className="w-full cursor-pointer sm:w-auto"
              onClick={() => setIsBulkUploadOpen(true)}
              aria-label="Upload Bulk Records"
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              <span className="sm:hidden">Upload</span>
              <span className="hidden sm:inline">Upload Bulk Records</span>
            </Button>
          </div>
          <AddCashDialog
            open={isAddCashOpen}
            onOpenChange={setIsAddCashOpen}
            onCashAdded={() => {
              showSuccessToast("Cash added successfully");
            }}
            onClose={() => setIsAddCashOpen(false)}
          />
        </div>
      </div>

      <StatsCards
        totalExpenses={totalExpenses}
        onHandCash={onHandCash}
        expenses={expenses}
        userId={userId}
        dateRange={dateRange}
        refreshKey={refreshKey}
      />

      {/* Mobile View with Accordion */}
      <div className="md:hidden">
        <Accordion type="multiple" className="w-full">
          <AccordionItem value="daily-expenses">
            <AccordionTrigger>
              <div className="flex flex-row items-center justify-between w-full">
                <span className="font-semibold text-lg">Daily Expenses</span>
                <span className="text-xs text-muted-foreground ml-2">
                  tap to show/hide
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <AreaChart data={chartData} />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="expense-distribution">
            <AccordionTrigger>
              <div className="flex flex-row items-center justify-between w-full">
                <span className="font-semibold text-lg">
                  Expense Distribution
                </span>
                <span className="text-xs text-muted-foreground ml-2">
                  tap to show/hide
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <ExpensePieChart
                userId={userId}
                dateRange={dateRange}
                refreshKey={refreshKey}
              />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      {/* Desktop View with Grid */}
      <div className="hidden md:grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-xl font-bold m-4">Daily Expenses</h2>
          <AreaChart data={chartData} />
        </Card>

        <ExpensePieChart
          userId={userId}
          dateRange={dateRange}
          refreshKey={refreshKey}
        />
      </div>

      <DataTable
        columns={columns}
        data={filteredExpenses}
        searchKey="description"
        pageSize={10}
        filters={filterOptions}
        onFilterChange={setFilters}
        onBulkDelete={handleBulkDeleteRequest}
        bulkDeleteResetKey={bulkDeleteResetKey}
        loading={isLoading}
        meta={tableMeta}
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
    </div>
  );
}
