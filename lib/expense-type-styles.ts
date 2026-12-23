import { ExpenseType } from "./types";

const EXPENSE_TYPE_BADGES: Record<ExpenseType, string> = {
  [ExpenseType.Need]: "bg-accent text-accent-foreground",
  [ExpenseType.Want]: "bg-[#fff0d5] text-[#935008]",
  [ExpenseType.NotSure]: "bg-muted text-muted-foreground",
};

export function getExpenseTypeBadge(type: ExpenseType): string {
  return EXPENSE_TYPE_BADGES[type] ?? "bg-muted text-muted-foreground";
}
