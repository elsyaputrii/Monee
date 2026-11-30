export const INCOME_SOURCES = [
  "uang_jajan",
  "gaji_magang",
  "pemberian",
  "beasiswa",
  "lainnya",
] as const;

export const EXPENSE_CATEGORIES = [
  "makanan",
  "transport",
  "belanja",
  "tagihan",
  "hiburan",
  "kesehatan",
  "pendidikan",
  "lainnya",
] as const;

export const DEBT_TYPES = ["utang", "piutang"] as const;

export type IncomeSource = (typeof INCOME_SOURCES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type DebtType = (typeof DEBT_TYPES)[number];
