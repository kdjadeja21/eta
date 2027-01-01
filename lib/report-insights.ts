import type {
  ReportSummary,
  DailyTotal,
  CategoryBreakdown,
  TypeBreakdown,
  Report,
} from "./report-service";

// ─── Day grid for calendar heatmap ────────────────────────────────────────────

export interface DayCell {
  date: string; // "yyyy-MM-dd"
  amount: number;
  dayNum: number; // 1-31
  weekday: number; // 0=Sun … 6=Sat
  isPadding: boolean; // filler before day 1
  isToday: boolean;
}

export function buildDayGrid(month: string, dailyTotals: DailyTotal[]): DayCell[] {
  const [year, monthNum] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const firstWeekday = new Date(year, monthNum - 1, 1).getDay(); // 0=Sun
  const todayStr = new Date().toISOString().slice(0, 10);

  const amountByDate: Record<string, number> = {};
  for (const d of dailyTotals) {
    amountByDate[d.date] = d.amount;
  }

  const cells: DayCell[] = [];

  // Padding cells before month starts
  for (let p = 0; p < firstWeekday; p++) {
    cells.push({ date: "", amount: 0, dayNum: 0, weekday: p, isPadding: true, isToday: false });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(monthNum).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    const dateStr = `${year}-${mm}-${dd}`;
    cells.push({
      date: dateStr,
      amount: amountByDate[dateStr] ?? 0,
      dayNum: d,
      weekday: (firstWeekday + d - 1) % 7,
      isPadding: false,
      isToday: dateStr === todayStr,
    });
  }

  return cells;
}

// ─── Insights / highlight chips ───────────────────────────────────────────────

export interface Highlight {
  emoji: string;
  text: string;
}

export function deriveHighlights(
  summary: ReportSummary,
  month: string,
  hideAmounts = false,
): Highlight[] {
  const chips: Highlight[] = [];
  const { byType, topCategories, dailyTotals, transactionCount, totalSpent, avgDaily, largestExpense, largestExpenseDescription } = summary;

  const monthDays = buildDayGrid(month, dailyTotals).filter(
    (cell) => !cell.isPadding
  );
  const activeDays = monthDays.filter((d) => d.amount > 0).length;
  const totalDays = monthDays.length;

  const grandTotal = byType.need + byType.want + byType.not_sure;

  if (grandTotal > 0) {
    const needsPct = Math.round((byType.need / grandTotal) * 100);
    const wantsPct = Math.round((byType.want / grandTotal) * 100);
    if (needsPct >= 60) chips.push({ emoji: "✅", text: `${needsPct}% of spend was on essentials — great discipline` });
    else if (wantsPct >= 50) chips.push({ emoji: "🛍️", text: `${wantsPct}% of spend went to wants this month` });
    else chips.push({ emoji: "⚖️", text: `Balanced month: ${needsPct}% needs, ${wantsPct}% wants` });
  }

  if (topCategories[0]) {
    chips.push({
      emoji: "🏆",
      text: `Top category: ${topCategories[0].category} (${topCategories[0].percentage.toFixed(0)}% of total)`,
    });
  }

  chips.push({ emoji: "📅", text: `Spent on ${activeDays} of ${Math.max(activeDays, totalDays)} days` });

  if (transactionCount > 0 && totalSpent > 0) {
    const avgTxn = totalSpent / transactionCount;
    chips.push({
      emoji: "🧾",
      text: `${transactionCount} transactions · avg ${hideAmounts ? "••••" : _compact(avgTxn)} each`,
    });
  }

  if (largestExpense > 0 && largestExpenseDescription) {
    chips.push({
      emoji: "💸",
      text: `Biggest single expense: "${largestExpenseDescription}"`,
    });
  }

  // Best / worst day
  if (dailyTotals.length > 0) {
    const peak = dailyTotals.reduce((a, b) => (b.amount > a.amount ? b : a));
    if (peak.amount > 0) {
      const dayLabel = _dayLabel(peak.date);
      chips.push({ emoji: "📈", text: `Highest-spend day: ${dayLabel}` });
    }
  }

  return chips;
}

function _compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1000).toFixed(1)}K`;
  return n.toFixed(0);
}

function _dayLabel(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  } catch {
    return dateStr;
  }
}

// ─── Needs vs Wants verdict ────────────────────────────────────────────────────

export interface NeedsWantsVerdict {
  needsPct: number;
  wantsPct: number;
  notSurePct: number;
  label: string;
  tone: "positive" | "neutral" | "warning";
  description: string;
}

export function needsWantsVerdict(byType: TypeBreakdown): NeedsWantsVerdict {
  const total = byType.need + byType.want + byType.not_sure;
  if (total === 0) {
    return { needsPct: 0, wantsPct: 0, notSurePct: 0, label: "No data", tone: "neutral", description: "No expense type data available." };
  }
  const needsPct = Math.round((byType.need / total) * 100);
  const wantsPct = Math.round((byType.want / total) * 100);
  const notSurePct = 100 - needsPct - wantsPct;

  let label: string;
  let tone: NeedsWantsVerdict["tone"];
  let description: string;

  if (needsPct >= 70) {
    label = "Disciplined";
    tone = "positive";
    description = "Mostly covering essentials. Well managed.";
  } else if (needsPct >= 50) {
    label = "Balanced";
    tone = "positive";
    description = "Good balance between needs and wants.";
  } else if (wantsPct >= 60) {
    label = "Want-heavy";
    tone = "warning";
    description = "More than half went to discretionary spending.";
  } else if (notSurePct >= 40) {
    label = "Uncategorized";
    tone = "neutral";
    description = "A lot of expenses haven't been classified yet.";
  } else {
    label = "Mixed";
    tone = "neutral";
    description = "A mix of needs, wants, and unclassified spend.";
  }

  return { needsPct, wantsPct, notSurePct, label, tone, description };
}

// ─── Month-over-month comparison ──────────────────────────────────────────────

export type Trend = "up" | "down" | "flat" | "new";

export interface CategoryTrend {
  category: string;
  currentAmount: number;
  previousAmount: number;
  delta: number; // absolute
  deltaPct: number; // signed %
  trend: Trend;
}

export interface MoMComparison {
  totalDeltaPct: number;
  totalDelta: number;
  trend: Trend;
  needsDeltaPct: number;
  wantsDeltaPct: number;
  categoryTrends: CategoryTrend[];
}

export function compareReports(current: Report, previous: Report): MoMComparison {
  const curTotal = current.summary.totalSpent;
  const prevTotal = previous.summary.totalSpent;

  const totalDelta = curTotal - prevTotal;
  const totalDeltaPct = prevTotal > 0 ? (totalDelta / prevTotal) * 100 : 0;
  const totalTrend: Trend = Math.abs(totalDeltaPct) < 1 ? "flat" : totalDelta > 0 ? "up" : "down";

  const curNeedsTotal = current.summary.byType.need + current.summary.byType.want + current.summary.byType.not_sure;
  const prevNeedsTotal = previous.summary.byType.need + previous.summary.byType.want + previous.summary.byType.not_sure;
  const curNeedsPct = curNeedsTotal > 0 ? (current.summary.byType.need / curNeedsTotal) * 100 : 0;
  const prevNeedsPct = prevNeedsTotal > 0 ? (previous.summary.byType.need / prevNeedsTotal) * 100 : 0;
  const needsDeltaPct = curNeedsPct - prevNeedsPct;

  const curWantsPct = curNeedsTotal > 0 ? (current.summary.byType.want / curNeedsTotal) * 100 : 0;
  const prevWantsPct = prevNeedsTotal > 0 ? (previous.summary.byType.want / prevNeedsTotal) * 100 : 0;
  const wantsDeltaPct = curWantsPct - prevWantsPct;

  const prevCatMap: Record<string, number> = {};
  for (const c of previous.summary.topCategories) {
    prevCatMap[c.category] = c.amount;
  }

  const categoryTrends: CategoryTrend[] = current.summary.topCategories.map((c) => {
    const prev = prevCatMap[c.category] ?? 0;
    const delta = c.amount - prev;
    const deltaPct = prev > 0 ? (delta / prev) * 100 : 100;
    const trend: Trend = prev === 0 ? "new" : Math.abs(deltaPct) < 2 ? "flat" : delta > 0 ? "up" : "down";
    return { category: c.category, currentAmount: c.amount, previousAmount: prev, delta, deltaPct, trend };
  });

  return { totalDeltaPct, totalDelta, trend: totalTrend, needsDeltaPct, wantsDeltaPct, categoryTrends };
}

// ─── Weekday breakdown ─────────────────────────────────────────────────────────

export interface WeekdaySpend {
  day: string; // "Sun", "Mon", …
  amount: number;
  txCount: number;
}

export function weekdayBreakdown(dailyTotals: DailyTotal[]): WeekdaySpend[] {
  const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const acc: Record<number, { amount: number; txCount: number }> = {};
  for (let i = 0; i < 7; i++) acc[i] = { amount: 0, txCount: 0 };

  for (const d of dailyTotals) {
    if (d.amount === 0) continue;
    const wd = new Date(d.date).getDay();
    acc[wd].amount += d.amount;
    acc[wd].txCount += 1;
  }

  return DAY_NAMES.map((day, i) => ({ day, ...acc[i] }));
}

// ─── Fixed vs new, over up to the previous 3 months ──────────────────────────

export type ExpenseMatchMode = "description" | "category";

export interface BaselineExpense {
  amount: number;
  description?: string;
  category?: string;
  /** Calendar month the expense belongs to, "yyyy-MM". */
  month: string;
}

export interface FixedOrNewItem {
  key: string;
  label: string;
  currentAmount: number;
  priorAmount: number;
  /** How many of the earlier months with data included this expense. */
  priorMonthCount: number;
  transactionCount: number;
}

export interface FixedVsNewInsight {
  mode: ExpenseMatchMode;
  /** Earlier months (oldest first) that actually contain expenses. */
  comparedMonthKeys: string[];
  /** Always the full lookback window, even when a month has no expenses. */
  lookbackMonthKeys: string[];
  fixed: FixedOrNewItem[];
  added: FixedOrNewItem[];
  fixedTotal: number;
  addedTotal: number;
}

const EMPTY_DESCRIPTION = "No description";
const EMPTY_CATEGORY = "Uncategorized";

/** Up to `count` calendar months immediately before `month`, oldest first. */
export function previousMonthKeys(month: string, count = 3): string[] {
  if (!/^\d{4}-\d{2}$/.test(month) || count < 1) return [];
  const [year, monthNum] = month.split("-").map(Number);
  const keys: string[] = [];
  for (let i = count; i >= 1; i--) {
    const d = new Date(year, monthNum - 1 - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

/**
 * Split this month's spending into expenses already seen in the previous
 * months (`fixed`) and expenses that show up for the first time (`added`).
 * Matching is by normalized description or category.
 */
export function buildFixedVsNewInsight(
  expenses: BaselineExpense[],
  reportMonth: string,
  mode: ExpenseMatchMode,
  lookback = 3,
): FixedVsNewInsight {
  const lookbackMonthKeys = previousMonthKeys(reportMonth, lookback);
  const priorSet = new Set(lookbackMonthKeys);
  const monthsWithData = new Set<string>();
  const groups = new Map<
    string,
    {
      label: string;
      currentAmount: number;
      currentCount: number;
      priorAmount: number;
      priorMonths: Set<string>;
    }
  >();

  for (const expense of expenses) {
    const inCurrent = expense.month === reportMonth;
    const inPrior = priorSet.has(expense.month);
    if (!inCurrent && !inPrior) continue;
    if (!Number.isFinite(expense.amount)) continue;

    if (inPrior) monthsWithData.add(expense.month);

    const { key, label } = expenseGroup(mode, expense);
    let acc = groups.get(key);
    if (!acc) {
      acc = {
        label,
        currentAmount: 0,
        currentCount: 0,
        priorAmount: 0,
        priorMonths: new Set(),
      };
      groups.set(key, acc);
    } else if (inCurrent) {
      acc.label = label;
    }

    if (inCurrent) {
      acc.currentAmount += expense.amount;
      acc.currentCount += 1;
    } else {
      acc.priorAmount += expense.amount;
      acc.priorMonths.add(expense.month);
    }
  }

  const fixed: FixedOrNewItem[] = [];
  const added: FixedOrNewItem[] = [];

  for (const [key, acc] of groups) {
    if (acc.currentCount === 0) continue;
    const item: FixedOrNewItem = {
      key,
      label: acc.label,
      currentAmount: acc.currentAmount,
      priorAmount: acc.priorAmount,
      priorMonthCount: acc.priorMonths.size,
      transactionCount: acc.currentCount,
    };
    if (acc.priorMonths.size > 0) fixed.push(item);
    else added.push(item);
  }

  const byAmount = (a: FixedOrNewItem, b: FixedOrNewItem) =>
    b.currentAmount - a.currentAmount || a.label.localeCompare(b.label);
  fixed.sort(byAmount);
  added.sort(byAmount);

  return {
    mode,
    comparedMonthKeys: lookbackMonthKeys.filter((key) => monthsWithData.has(key)),
    lookbackMonthKeys,
    fixed,
    added,
    fixedTotal: fixed.reduce((sum, item) => sum + item.currentAmount, 0),
    addedTotal: added.reduce((sum, item) => sum + item.currentAmount, 0),
  };
}

function expenseGroup(
  mode: ExpenseMatchMode,
  expense: BaselineExpense,
): { key: string; label: string } {
  switch (mode) {
    case "description":
      return labeledGroup(expense.description, EMPTY_DESCRIPTION);
    case "category":
      return labeledGroup(expense.category, EMPTY_CATEGORY);
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

function labeledGroup(raw: string | undefined, emptyLabel: string): { key: string; label: string } {
  const cleaned = (raw ?? "").trim().replace(/\s+/g, " ");
  if (!cleaned) return { key: "", label: emptyLabel };
  return { key: cleaned.toLowerCase(), label: cleaned };
}

// ─── Outdated report detection ────────────────────────────────────────────────

export interface ReportStalenessExpense {
  amount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

function timestampMs(value: Date | undefined | null): number | null {
  if (!value) return null;
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function moneyEquals(a: number, b: number): boolean {
  return Math.round(a * 100) === Math.round(b * 100);
}

/**
 * True when this month's live expenses no longer match the saved report.
 * Timestamp checks catch edits that keep the same total and count; total/count
 * checks catch deletions, moves, and expenses that lack timestamps.
 * AI categorization during generation writes `updatedAt` before `generatedAt`,
 * so a freshly generated report stays current.
 */
export function isReportOutdated(
  report: Pick<Report, "generatedAt" | "summary">,
  expenses: ReportStalenessExpense[],
): boolean {
  const generatedAtMs = timestampMs(report.generatedAt);
  if (generatedAtMs !== null) {
    for (const expense of expenses) {
      const createdAtMs = timestampMs(expense.createdAt);
      const updatedAtMs = timestampMs(expense.updatedAt);
      if (
        (createdAtMs !== null && createdAtMs > generatedAtMs) ||
        (updatedAtMs !== null && updatedAtMs > generatedAtMs)
      ) {
        return true;
      }
    }
  }

  const currentTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const savedTotal = report.summary?.totalSpent ?? 0;
  const savedCount = report.summary?.transactionCount ?? 0;
  return expenses.length !== savedCount || !moneyEquals(currentTotal, savedTotal);
}
