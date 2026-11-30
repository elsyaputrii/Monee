import { z } from "zod";
import { isRealDate } from "./date";

/** Nominal uang: angka positif, maksimal 2 desimal. */
export const amountSchema = z
  .number({ error: "Nominal harus berupa angka" })
  .positive("Nominal harus lebih dari 0")
  .max(9_999_999_999_999, "Nominal terlalu besar")
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
    message: "Nominal maksimal 2 angka di belakang koma",
  });

export const dateSchema = z
  .string({ error: "Tanggal wajib diisi" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine(isRealDate, { message: "Tanggal tidak valid" });

export const monthSchema = z
  .string({ error: "Bulan wajib diisi" })
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Format bulan harus YYYY-MM");

export const noteSchema = z
  .string()
  .trim()
  .max(255, "Keterangan maksimal 255 karakter")
  .nullish()
  .transform((value) => (value ? value : null));

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("ID tidak valid"),
});
