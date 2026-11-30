import { z } from "zod";
import { dateSchema, monthSchema } from "../../utils/schemas";

export const transactionQuerySchema = z.object({
  type: z.enum(["all", "income", "expense", "debt_payment"]).default("all"),
  category: z.string().trim().max(30).optional(),
  q: z.string().trim().max(100).optional(),
  month: monthSchema.optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type TransactionQuery = z.infer<typeof transactionQuerySchema>;
