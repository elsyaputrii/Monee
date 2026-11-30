import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../../config/database";
import { monthRange, round2 } from "../../utils/date";
import { notFound } from "../../utils/errors";
import type { IncomeInput, IncomeListQuery } from "./income.validation";

interface IncomeRow extends RowDataPacket {
  id: number;
  source: string;
  amount: number;
  income_date: string;
  note: string | null;
  created_at: string;
}

const toIncome = (row: IncomeRow) => ({
  id: row.id,
  source: row.source,
  amount: Number(row.amount),
  date: row.income_date,
  note: row.note,
  createdAt: row.created_at,
});

export async function listIncome(userId: number, query: IncomeListQuery) {
  const where = ["user_id = ?"];
  const params: (string | number)[] = [userId];

  if (query.month) {
    const { start, end } = monthRange(query.month);
    where.push("income_date >= ? AND income_date < ?");
    params.push(start, end);
  }
  if (query.source) {
    where.push("source = ?");
    params.push(query.source);
  }

  const [rows] = await pool.query<IncomeRow[]>(
    `SELECT id, source, amount, income_date, note, created_at
       FROM incomes
      WHERE ${where.join(" AND ")}
      ORDER BY income_date DESC, id DESC
      LIMIT 500`,
    params,
  );

  const items = rows.map(toIncome);
  const total = round2(items.reduce((sum, item) => sum + item.amount, 0));
  return { items, total };
}

export async function getIncome(userId: number, id: number) {
  const [rows] = await pool.query<IncomeRow[]>(
    `SELECT id, source, amount, income_date, note, created_at
       FROM incomes WHERE id = ? AND user_id = ? LIMIT 1`,
    [id, userId],
  );
  if (!rows[0]) throw notFound("Pemasukan tidak ditemukan");
  return toIncome(rows[0]);
}

export async function createIncome(userId: number, input: IncomeInput) {
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO incomes (user_id, source, amount, income_date, note) VALUES (?, ?, ?, ?, ?)",
    [userId, input.source, input.amount, input.date, input.note],
  );
  return getIncome(userId, result.insertId);
}

export async function updateIncome(userId: number, id: number, input: IncomeInput) {
  await getIncome(userId, id);
  await pool.query(
    `UPDATE incomes SET source = ?, amount = ?, income_date = ?, note = ?
      WHERE id = ? AND user_id = ?`,
    [input.source, input.amount, input.date, input.note, id, userId],
  );
  return getIncome(userId, id);
}

export async function deleteIncome(userId: number, id: number) {
  await getIncome(userId, id);
  await pool.query("DELETE FROM incomes WHERE id = ? AND user_id = ?", [id, userId]);
}
