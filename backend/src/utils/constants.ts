export const INCOME_SOURCES = [
  "uang_jajan",
  "gaji_magang",
  "pemberian",
  "beasiswa",
  "lainnya",
] as const;

/** Kategori pengeluaran biasa (bisa dianggarkan). */
export const SPENDING_CATEGORIES = [
  "makanan",
  "transport",
  "belanja",
  "tagihan",
  "hiburan",
  "kesehatan",
  "pendidikan",
  "lainnya",
] as const;

/**
 * Tabungan dicatat sebagai pengeluaran (mengurangi saldo), tetapi TIDAK dihitung
 * ke anggaran bulanan maupun rincian kategori pengeluaran.
 */
export const SAVING_CATEGORY = "tabungan" as const;

/** Semua nilai kategori yang boleh disimpan di tabel expenses. */
export const EXPENSE_CATEGORIES = [...SPENDING_CATEGORIES, SAVING_CATEGORY] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  // pengeluaran
  makanan: "Makanan",
  transport: "Transport",
  belanja: "Belanja",
  tagihan: "Tagihan",
  hiburan: "Hiburan",
  kesehatan: "Kesehatan",
  pendidikan: "Pendidikan",
  lainnya: "Lainnya",
  tabungan: "Tabungan",
  // pemasukan
  uang_jajan: "Uang Jajan",
  gaji_magang: "Gaji Magang",
  pemberian: "Pemberian",
  beasiswa: "Beasiswa",
  // utang
  utang: "Bayar Utang",
  piutang: "Terima Piutang",
};

export const labelOf = (value: string): string => CATEGORY_LABELS[value] ?? value;

export const DEBT_TYPES = ["utang", "piutang"] as const;

export type IncomeSource = (typeof INCOME_SOURCES)[number];
export type SpendingCategory = (typeof SPENDING_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type DebtType = (typeof DEBT_TYPES)[number];