import { env } from "../config/env";

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** Tanggal hari ini (YYYY-MM-DD) pada zona waktu APP_TIMEZONE. */
export function todayString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: env.APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Bulan berjalan (YYYY-MM). */
export function currentMonth(): string {
  return todayString().slice(0, 7);
}

export function isRealDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Rentang bulan: start = tanggal 1 (inklusif), end = tanggal 1 bulan berikutnya (eksklusif). */
export function monthRange(month: string): { start: string; end: string } {
  const [year, m] = month.split("-").map(Number);
  const nextYear = m === 12 ? year + 1 : year;
  const nextMonth = m === 12 ? 1 : m + 1;
  return {
    start: `${pad(year, 4)}-${pad(m)}-01`,
    end: `${pad(nextYear, 4)}-${pad(nextMonth)}-01`,
  };
}

export function yearRange(year: number): { start: string; end: string } {
  return { start: `${pad(year, 4)}-01-01`, end: `${pad(year + 1, 4)}-01-01` };
}

export function addMonths(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  const index = year * 12 + (m - 1) + delta;
  return `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}`;
}

export function daysInMonth(month: string): number {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

/** Pembulatan 2 desimal agar penjumlahan desimal tidak menumpuk selisih kecil. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function percentOf(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}
