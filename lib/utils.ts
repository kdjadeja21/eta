import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatExpenseType, ExpenseType } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Custom utility functions to replace date-fns functions

/**
 * Formats a date into a specified string format.
 * @param date - The date to format.
 * @param formatStr - The format string (e.g., 'MMM dd, yyyy').
 */
export function formatDate(date: Date, formatStr: string): string {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
    return "Invalid Date";
  }

  if (formatStr === "yyyy-MM-dd") {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const options: Intl.DateTimeFormatOptions = {};

  if (formatStr.includes("MMM")) options.month = "short";
  if (formatStr.includes("LLL")) options.month = "long";
  if (formatStr.includes("dd")) options.day = "2-digit";
  if (formatStr.includes("yyyy") || formatStr.includes("y"))
    options.year = "numeric";

  return new Intl.DateTimeFormat("en-US", options).format(date);
}

/**
 * Generates an array of dates within a specified interval.
 * @param start - The start date of the interval.
 * @param end - The end date of the interval.
 */
export function eachDayOfInterval({
  start,
  end,
}: {
  start: Date;
  end: Date;
}): Date[] {
  const dates: Date[] = [];
  let currentDate = new Date(start);

  while (currentDate <= end) {
    dates.push(new Date(currentDate));
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return dates;
}

/**
 * Checks if two dates are on the same day.
 * @param dateLeft - The first date to compare.
 * @param dateRight - The second date to compare.
 */
export function isSameDay(dateLeft: Date, dateRight: Date): boolean {
  return (
    dateLeft.getFullYear() === dateRight.getFullYear() &&
    dateLeft.getMonth() === dateRight.getMonth() &&
    dateLeft.getDate() === dateRight.getDate()
  );
}

/**
 * Gets the start of the month for a given date.
 * @param date - The date to get the start of the month for.
 */
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * Extracts unique Paid By options from records.
 * @param records - Array of expense records.
 */
export function getPaidByOptions(
  records: any[]
): { value: string; label: string }[] {
  const uniquePaidBy = Array.from(
    new Set(records.map((record) => record.paidBy))
  );
  const paidByOptions = uniquePaidBy.map((paidBy) => ({
    value: paidBy,
    label: paidBy,
  }));

  // If there are no records or payment methods, return default options
  if (paidByOptions.length === 0) {
    return DEFAULT_PAID_BY_OPTIONS;
  }
  return paidByOptions;
}

// Default options for first-time users
const DEFAULT_PAID_BY_OPTIONS = [
  { value: "Cash", label: "Cash" },
  { value: "Credit Card", label: "Credit Card" },
  { value: "Debit Card", label: "Debit Card" },
  { value: "UPI", label: "UPI" },
  { value: "Bank Transfer", label: "Bank Transfer" },
  { value: "Digital Wallet", label: "Digital Wallet" },
];

const DEFAULT_CATEGORIES = [
  { value: "Food & Dining", label: "Food & Dining" },
  { value: "Transportation", label: "Transportation" },
  { value: "Shopping", label: "Shopping" },
  { value: "Utilities", label: "Utilities" },
  { value: "Healthcare", label: "Healthcare" },
  { value: "Entertainment", label: "Entertainment" },
  { value: "Education", label: "Education" },
  { value: "Housing", label: "Housing" },
  { value: "Travel", label: "Travel" },
  { value: "Personal Care", label: "Personal Care" },
];

const DEFAULT_SUBCATEGORIES: Record<
  string,
  Array<{ value: string; label: string }>
> = {
  "Food & Dining": [
    { value: "Restaurants", label: "Restaurants" },
    { value: "Groceries", label: "Groceries" },
    { value: "Fast Food", label: "Fast Food" },
    { value: "Coffee Shops", label: "Coffee Shops" },
  ],
  Transportation: [
    { value: "Fuel", label: "Fuel" },
    { value: "Public Transit", label: "Public Transit" },
    { value: "Taxi/Ride Share", label: "Taxi/Ride Share" },
    { value: "Parking", label: "Parking" },
  ],
  Shopping: [
    { value: "Clothing", label: "Clothing" },
    { value: "Electronics", label: "Electronics" },
    { value: "Home Goods", label: "Home Goods" },
    { value: "Gifts", label: "Gifts" },
  ],
  Utilities: [
    { value: "Electricity", label: "Electricity" },
    { value: "Water", label: "Water" },
    { value: "Internet", label: "Internet" },
    { value: "Phone", label: "Phone" },
  ],
};

/**
 * Extracts unique Category options from records.
 * @param records - Array of expense records.
 */
export function getCategoryOptions(
  records: any[]
): { value: string; label: string }[] {
  const uniqueCategories = Array.from(
    new Set(records.map((record) => record.category))
  );
  const categoryOptions = uniqueCategories.map((category) => ({
    value: category,
    label: category,
  }));

  // If there are no records or categories, return default options
  if (categoryOptions.length === 0) {
    return DEFAULT_CATEGORIES;
  }
  return categoryOptions;
}

/**
 * Extracts unique Subcategory options based on a selected category.
 * @param records - Array of expense records.
 * @param selectedCategory - The selected category to filter subcategories.
 */
export function getSubcategoryOptions(
  records: any[],
  selectedCategory: string
): { value: string; label: string }[] {
  const subcategories = records
    .filter((record) => record.category === selectedCategory)
    .map((record) => record.subcategory)
    .filter((subcategory) => subcategory);

  const uniqueSubcategories = Array.from(new Set(subcategories));
  const subcategoryOptions = uniqueSubcategories.map((subcategory) => ({
    value: subcategory,
    label: subcategory,
  }));

  // If there are no records or subcategories, return default options for the selected category
  if (
    subcategoryOptions.length === 0 &&
    DEFAULT_SUBCATEGORIES[selectedCategory]
  ) {
    return DEFAULT_SUBCATEGORIES[selectedCategory];
  }
  return subcategoryOptions;
}

// Default tags for first-time users
const DEFAULT_TAGS = [
  { value: "monthly", label: "monthly" },
  { value: "essential", label: "essential" },
  { value: "bills", label: "bills" },
  { value: "groceries", label: "groceries" },
  { value: "entertainment", label: "entertainment" },
  { value: "shopping", label: "shopping" },
  { value: "travel", label: "travel" },
  { value: "health", label: "health" },
  { value: "education", label: "education" },
];

/**
 * Extracts unique Tag options from records.
 * @param records - Array of expense records.
 */
export function getTagOptions(
  records: any[]
): { value: string; label: string }[] {
  const tags = records.flatMap((record) => record.tags || []);
  const uniqueTags = Array.from(new Set(tags));
  const tagOptions = uniqueTags.map((tag) => ({ value: tag, label: tag }));

  // If there are no records or tags, return default options
  if (tagOptions.length === 0) {
    return DEFAULT_TAGS;
  }
  return tagOptions;
}

// Define the export columns and their keys in the desired order
const EXPORT_COLUMNS = [
  { header: "Date", key: "date" },
  { header: "Amount", key: "amount" },
  { header: "Description", key: "description" },
  { header: "Paid By", key: "paidBy" },
  { header: "Category", key: "category" },
  { header: "Sub Category", key: "subcategory" },
  { header: "Tags", key: "tags" },
  { header: "Type", key: "type" },
];

// jsPDF built-in fonts cannot render these currency symbols.
export const CURRENCY_MAP: Record<string, string> = {
  "\u20B9": "Rs.", // ₹ → Rs.
  "\u20AC": "EUR ", // € → EUR
  "\u00A3": "GBP ", // £ (already Latin-1, but just in case)
  "\u00A5": "JPY ", // ¥
};

function replacePdfCurrencySymbols(text: string): string {
  let out = text;
  for (const [sym, rep] of Object.entries(CURRENCY_MAP)) {
    out = out.split(sym).join(rep);
  }
  return out;
}

// --- Export Utilities ---

/**
 * Exports data to an Excel file using exceljs.
 * @param data - Array of records (objects)
 * @param fullName - User's full name
 * @param dateRange - { from: Date, to: Date }
 * @param fileName - Optional file name
 */
export async function exportToExcel({
  data,
  fullName,
  dateRange,
  fileName = "records.xlsx",
  formatCurrency,
}: {
  data: any[];
  fullName: string;
  dateRange: { from?: Date; to?: Date };
  fileName?: string;
  formatCurrency?: (amount: number) => string;
}) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Records");

  // Header rows
  worksheet.addRow([`User: ${fullName}`]);
  worksheet.addRow([
    `Date Range: ${
      dateRange?.from ? formatDate(dateRange.from, "MMM dd, yyyy") : ""
    } - ${dateRange?.to ? formatDate(dateRange.to, "MMM dd, yyyy") : ""}`,
  ]);
  worksheet.addRow([]); // Empty row

  let headerRowIndex = worksheet.lastRow ? worksheet.lastRow.number + 1 : 4;

  if (!data.length) {
    worksheet.addRow(["No data available"]);
  } else {
    // Add column headers in the desired order
    worksheet.addRow(EXPORT_COLUMNS.map((col) => col.header));
    // Style header row
    const headerRow = worksheet.getRow(headerRowIndex);
    if (headerRow) {
      headerRow.font = { bold: true };
      headerRow.alignment = { horizontal: "center" };
      headerRow.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFD9EAF7" }, // Light blue
        };
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
      });
    }
    data.forEach((row) => {
      const rowValues = EXPORT_COLUMNS.map(({ key }) => {
        let value = row[key];
        if (key === "date" && value) {
          try {
            value = formatDate(new Date(value), "MMM dd, yyyy");
          } catch {}
        } else if (key === "amount" && typeof value === "number") {
          value = formatCurrency ? formatCurrency(value) : value;
        } else if (key === "type" && typeof value === "string") {
          value = formatExpenseType(value as ExpenseType);
        }
        if (Array.isArray(value)) return value.join(", ");
        if (typeof value === "object" && value !== null)
          return JSON.stringify(value);
        return value ?? "";
      });
      worksheet.addRow(rowValues);
    });
    // Add footer note
    worksheet.addRow([]);
    worksheet.addRow(["This is a computer-generated document."]);
    const footerRow = worksheet.lastRow;
    if (footerRow) {
      footerRow.font = { italic: true, color: { argb: "FF888888" } };
      footerRow.alignment = { horizontal: "center" };
      worksheet.mergeCells(`A${footerRow.number}:H${footerRow.number}`);
    }
  }

  // Style header rows
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(2).font = { italic: true };

  // Auto width for columns (guard for undefined)
  if (worksheet.columns) {
    worksheet.columns.forEach((column) => {
      let maxLength = 10;
      column.eachCell &&
        column.eachCell({ includeEmpty: true }, (cell) => {
          const cellValue = cell.value ? cell.value.toString() : "";
          maxLength = Math.max(maxLength, cellValue.length);
        });
      column.width = maxLength + 2;
    });
  }

  // Create buffer and trigger download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

/**
 * Exports data to a PDF file using jsPDF and autotable.
 * @param data - Array of records (objects)
 * @param fullName - User's full name
 * @param dateRange - { from: Date, to: Date }
 * @param fileName - Optional file name
 */
export async function exportToPDF({
  data,
  fullName,
  dateRange,
  fileName = "records.pdf",
  formatCurrency,
}: {
  data: any[];
  fullName: string;
  dateRange: { from?: Date; to?: Date };
  fileName?: string;
  formatCurrency?: (amount: number) => string;
}) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text(`User: ${fullName}`, 14, 14);
  doc.text(
    `Date Range: ${
      dateRange?.from ? formatDate(dateRange.from, "MMM dd, yyyy") : ""
    } - ${dateRange?.to ? formatDate(dateRange.to, "MMM dd, yyyy") : ""}`,
    14,
    22
  );
  if (!data.length) {
    doc.text("No data available", 14, 40);
  } else {
    const headers = EXPORT_COLUMNS.map((col) => col.header);
    const rows = data.map((row) =>
      EXPORT_COLUMNS.map(({ key }) => {
        let value = row[key];
        if (key === "date" && value) {
          try {
            value = formatDate(new Date(value), "MMM dd, yyyy");
          } catch {}
        } else if (key === "amount" && typeof value === "number") {
          value = formatCurrency ? formatCurrency(value) : value;
          if (typeof value === "string") {
            value = replacePdfCurrencySymbols(value);
          }
        } else if (key === "type" && typeof value === "string") {
          value = formatExpenseType(value as ExpenseType);
        }
        if (Array.isArray(value)) return value.join(", ");
        if (typeof value === "object" && value !== null)
          return JSON.stringify(value);
        return value ?? "";
      })
    );
    autoTable(doc, {
      startY: 30,
      head: [headers],
      body: rows,
      styles: { fontSize: 10, halign: "center" },
      headStyles: {
        fillColor: [22, 160, 133],
        fontStyle: "bold",
        halign: "center",
      },
    });
    // Add footer note
    const pageHeight = doc.internal.pageSize.height;
    doc.setFontSize(10);
    doc.setTextColor(136, 136, 136);
    doc.text(
      "This file is automatically generated.",
      doc.internal.pageSize.width / 2,
      pageHeight - 10,
      { align: "center" }
    );
  }
  doc.save(fileName);
}

function toCsvCell(value: unknown) {
  // A leading quote stops spreadsheets from running a value as a formula.
  const text = String(value ?? "").replace(/^\s*[=+@\-\t\r]/, "'$&");
  return `"${text.replace(/"/g, '""')}"`;
}

/** Exports records as CSV that the bulk upload can read back. */
export function exportToCSV({
  data,
  fileName = "records.csv",
}: {
  data: any[];
  fileName?: string;
}) {
  const rows = data.map((row) =>
    EXPORT_COLUMNS.map(({ key }) => {
      const value = row[key];
      if (key === "date") return formatDate(value, "yyyy-MM-dd");
      if (key === "amount") return value;
      return Array.isArray(value) ? value.join(", ") : value;
    }),
  );
  const csv = [EXPORT_COLUMNS.map((col) => col.header), ...rows]
    .map((row) => row.map(toCsvCell).join(","))
    .join("\r\n");

  const url = window.URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  window.URL.revokeObjectURL(url);
}
