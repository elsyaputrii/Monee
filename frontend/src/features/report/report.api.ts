import { api, downloadFile } from "@/lib/api";
import type { MonthlyReport, YearlyReport } from "@/types";

export type ExportFormat = "xlsx" | "pdf";

export const reportApi = {
  monthly: (month: string) => api<MonthlyReport>("/reports/monthly", { query: { month } }),
  yearly: (year: number) => api<YearlyReport>("/reports/yearly", { query: { year } }),
  exportMonthly: (month: string, format: ExportFormat) =>
    downloadFile("/reports/export", { period: "month", month, format }, `Laporan Monee ${month}.${format}`),
  exportYearly: (year: number, format: ExportFormat) =>
    downloadFile("/reports/export", { period: "year", year, format }, `Laporan Monee ${year}.${format}`),
};