import { addMonths, daysInMonth, monthRange, round2, yearRange } from "../../utils/date";
import {
  emptyFlows,
  getBalanceSummary,
  getExpenseByCategory,
  getFlowsByDate,
  getFlowsByMonth,
  getIncomeBySource,
  getOpeningBalance,
  getSavingTotal,
  netOf,
} from "../dashboard/balance.service";

const pad2 = (value: number) => String(value).padStart(2, "0");

export async function getMonthlyReport(userId: number, month: string) {
  const { start, end } = monthRange(month);

  const [summary, expenseByCategory, incomeBySource, byDate] = await Promise.all([
    getBalanceSummary(userId, start, end),
    getExpenseByCategory(userId, start, end),
    getIncomeBySource(userId, start, end),
    getFlowsByDate(userId, start, end),
  ]);

  // Grafik harian: pemasukan & pengeluaran per hari (semua hari dalam bulan, termasuk yang kosong)
  const daily = Array.from({ length: daysInMonth(month) }, (_, index) => ({
    date: `${month}-${pad2(index + 1)}`,
    income: 0,
    expense: 0,
  }));
  for (const row of byDate) {
    const day = daily.find((item) => item.date === row.date);
    if (!day) continue;
    if (row.kind === "income") day.income = round2(day.income + row.total);
    if (row.kind === "expense") day.expense = round2(day.expense + row.total);
  }

  return { month, summary, expenseByCategory, incomeBySource, daily };
}

export async function getYearlyReport(userId: number, year: number) {
  const { start, end } = yearRange(year);

  const [openingOfYear, byMonth, expenseByCategory, incomeBySource, saving] = await Promise.all([
    getOpeningBalance(userId, start),
    getFlowsByMonth(userId, start, end),
    getExpenseByCategory(userId, start, end),
    getIncomeBySource(userId, start, end),
    getSavingTotal(userId, start, end),
  ]);

  // Saldo akhir tiap bulan menjadi saldo awal bulan berikutnya
  let runningBalance = openingOfYear;
  const totals = emptyFlows();
  const months = Array.from({ length: 12 }, (_, index) => {
    const key = addMonths(`${year}-01`, index);
    const flows = byMonth.get(key) ?? emptyFlows();
    const openingBalance = runningBalance;
    runningBalance = round2(runningBalance + netOf(flows));

    totals.income = round2(totals.income + flows.income);
    totals.expense = round2(totals.expense + flows.expense);
    totals.debtPaid = round2(totals.debtPaid + flows.debtPaid);
    totals.debtReceived = round2(totals.debtReceived + flows.debtReceived);

    return { month: index + 1, ...flows, openingBalance, closingBalance: runningBalance };
  });

  return {
    year,
    summary: { openingBalance: openingOfYear, ...totals, saving, closingBalance: runningBalance },
    months,
    expenseByCategory,
    incomeBySource,
  };
}