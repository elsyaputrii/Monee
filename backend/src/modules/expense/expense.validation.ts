import { z } from "zod";
import { EXPENSE_CATEGORIES } from "../../utils/constants";
import { amountSchema, dateSchema, monthSchema, noteSchema } from "../../utils/schemas";

export const expenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES, { error: "Kategori pengeluaran tidak valid" }),
  amount: amountSchema,
  date: dateSchema,
  note: noteSchema,
});

export const expenseListQuerySchema = z.object({
  month: monthSchema.optional(),
  category: z.enum(EXPENSE_CATEGORIES, { error: "Kategori pengeluaran tidak valid" }).optional(),
  /** spending = pengeluaran biasa, saving = tabungan; kosong = semua */
  group: z.enum(["spending", "saving"]).optional(),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
export type ExpenseListQuery = z.infer<typeof expenseListQuerySchema>;