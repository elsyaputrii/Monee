import { z } from "zod";
import { INCOME_SOURCES } from "../../utils/constants";
import { amountSchema, dateSchema, monthSchema, noteSchema } from "../../utils/schemas";

export const incomeSchema = z.object({
  source: z.enum(INCOME_SOURCES, { error: "Sumber pemasukan tidak valid" }),
  amount: amountSchema,
  date: dateSchema,
  note: noteSchema,
});

export const incomeListQuerySchema = z.object({
  month: monthSchema.optional(),
  source: z.enum(INCOME_SOURCES, { error: "Sumber pemasukan tidak valid" }).optional(),
});

export type IncomeInput = z.infer<typeof incomeSchema>;
export type IncomeListQuery = z.infer<typeof incomeListQuerySchema>;
