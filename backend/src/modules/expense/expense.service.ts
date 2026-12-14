import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../../config/database";
import { monthRange, round2 } from "../../utils/date";
import { SAVING_CATEGORY } from "../../utils/constants";
import { notFound } from "../../utils/errors";
import type { ExpenseInput, ExpenseListQuery } from "./expense.validation";

interface ExpenseRow extends RowDataPacket {
  id: number;
  category: string;
  amount: number;
  expense_date: string;
  note: string | null;
  created_at: string;
}

const toExpense = (row: ExpenseRow) => ({
  id: row.id,
  category: row.category,
  amount: Number(row.amount),
  date: row.expense_date,
  note: row.note,
  createdAt: row.created_at,
});

export async function listExpenses(userId: number, query: ExpenseListQuery) {
  const where = ["user_id = ?"];
  const params: (string | number)[] = [userId];

  if (query.month) {
    const { start, end } = monthRange(query.month);
    where.push("expense_date >= ? AND expense_date < ?");
    params.push(start, end);
  }
  if (query.category) {
    where.push("category = ?");
    params.push(query.category);
  }
  if (query.group === "saving") {
    where.push("category = ?");
    params.push(SAVING_CATEGORY);
  } else if (query.group === "spending") {
    where.push("category <> ?");
    params.push(SAVING_CATEGORY);
  }

  const [rows] = await pool.query<ExpenseRow[]>(
    `SELECT id, category, amount, expense_date, note, created_at
       FROM expenses
      WHERE ${where.join(" AND ")}
      ORDER BY expense_date DESC, id DESC
      LIMIT 500`,
    params,
  );

  const items = rows.map(toExpense);
  const total = round2(items.reduce((sum, item) => sum + item.amount, 0));
  return { items, total };
}

export async function getExpense(userId: number, id: number) {
  const [rows] = await pool.query<ExpenseRow[]>(
    `SELECT id, category, amount, expense_date, note, created_at
       FROM expenses WHERE id = ? AND user_id = ? LIMIT 1`,
    [id, userId],
  );
  if (!rows[0]) throw notFound("Pengeluaran tidak ditemukan");
  return toExpense(rows[0]);
}

export async function createExpense(userId: number, input: ExpenseInput) {
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO expenses (user_id, category, amount, expense_date, note) VALUES (?, ?, ?, ?, ?)",
    [userId, input.category, input.amount, input.date, input.note],
  );
  return getExpense(userId, result.insertId);
}

export async function updateExpense(userId: number, id: number, input: ExpenseInput) {
  await getExpense(userId, id);
  await pool.query(
    `UPDATE expenses SET category = ?, amount = ?, expense_date = ?, note = ?
      WHERE id = ? AND user_id = ?`,
    [input.category, input.amount, input.date, input.note, id, userId],
  );
  return getExpense(userId, id);
}

export async function deleteExpense(userId: number, id: number) {
  await getExpense(userId, id);
  await pool.query("DELETE FROM expenses WHERE id = ? AND user_id = ?", [id, userId]);
}