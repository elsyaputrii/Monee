import { z } from "zod";
import { monthSchema } from "../../utils/schemas";

export const monthlyReportQuerySchema = z.object({
  month: monthSchema.optional(),
});

export const yearlyReportQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});
