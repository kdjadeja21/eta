import * as z from "zod";
import { ExpenseType } from "@/lib/types";

export const expenseFormSchema = z.object({
  amount: z
    .number({
      required_error: "Amount is required",
      invalid_type_error: "Amount is required",
    })
    .min(0.01, "Amount must be greater than zero")
    .positive("Amount must be positive"),
  date: z.date(),
  description: z.string().min(1, "Description is required"),
  type: z.nativeEnum(ExpenseType),
  category: z.string(),
  paidBy: z.string().min(1, "Payment method is required"),
  subcategory: z.string(),
  tags: z.array(z.string()),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export const EXPENSE_FORM_ID = "add-expense-form";

export function getEmptyExpenseFormValues(defaultDate?: Date): Partial<ExpenseFormValues> {
  return {
    date: defaultDate ?? new Date(),
    amount: undefined,
    description: "",
    paidBy: "",
    category: "",
    subcategory: "",
    tags: [],
    type: ExpenseType.Need,
  };
}
