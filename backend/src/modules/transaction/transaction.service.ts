import type { RowDataPacket } from "mysql2";
import { pool } from "../../config/database";
import { monthRange, round2 } from "../../utils/date";
import type { TransactionQuery } from "./transaction.validation";

/**
 * Riwayat transaksi = gabungan pemasukan, pengeluaran, dan pembayaran utang.
 * Tiap baris punya `direction`: "in" (uang masuk) atau "out" (uang keluar).
 *   - pembayaran utang   -> out
 *   - penerimaan piutang -> in
 * Pembuatan data utang/piutang itu sendiri tidak muncul (tidak mengubah saldo).
 */
const UNION_SQL = `
  SELECT 'income' AS type, 'in' AS direction, id, source AS category, amount,
         income_date AS tx_date, note AS description, NULL AS person_name, created_at
    FROM incomes WHERE user_id = ?
  UNION ALL
  SELECT 'expense', 'out', id, category, amount,
         expense_date, note, NULL, created_at
    FROM expenses WHERE user_id = ?
  UNION ALL
  SELECT 'debt_payment',
         CASE WHEN d.type = 'utang' THEN 'out' ELSE 'in' END,
         p.id, d.type, p.amount, p.payment_date, p.note, d.person_name, p.created_at
    FROM debt_payments p
    JOIN debts d ON d.id = p.debt_id
   WHERE p.user_id = ?`;

interface TransactionRow extends RowDataPacket {
  type: "income" | "expense" | "debt_payment";
  direction: "in" | "out";
  id: number;
  category: string;
  amount: number;
  tx_date: string;
  description: string | null;
  person_name: string | null;
}

interface TotalsRow extends RowDataPacket {
  total_count: number;
  total_in: number;
  total_out: number;
}

const escapeLike = (value: string) => value.replace(/[!%_]/g, (char) => `!${char}`);

export async function listTransactions(userId: number, query: TransactionQuery) {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (query.type !== "all") {
    where.push("t.type = ?");
    params.push(query.type);
  }
  if (query.category) {
    where.push("t.category = ?");
    params.push(query.category);
  }
  if (query.month) {
    const { start, end } = monthRange(query.month);
    where.push("t.tx_date >= ? AND t.tx_date < ?");
    params.push(start, end);
  }
  if (query.from) {
    where.push("t.tx_date >= ?");
    params.push(query.from);
  }
  if (query.to) {
    where.push("t.tx_date <= ?");
    params.push(query.to);
  }
  if (query.q) {
    const like = `%${escapeLike(query.q)}%`;
    where.push(
      "(t.description LIKE ? ESCAPE '!' OR t.person_name LIKE ? ESCAPE '!' OR t.category LIKE ? ESCAPE '!')",
    );
    params.push(like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const unionParams = [userId, userId, userId];

  const [totals] = await pool.query<TotalsRow[]>(
    `SELECT COUNT(*) AS total_count,
            COALESCE(SUM(CASE WHEN t.direction = 'in' THEN t.amount ELSE 0 END), 0) AS total_in,
            COALESCE(SUM(CASE WHEN t.direction = 'out' THEN t.amount ELSE 0 END), 0) AS total_out
       FROM (${UNION_SQL}) t ${whereSql}`,
    [...unionParams, ...params],
  );

  const offset = (query.page - 1) * query.limit;
  const [rows] = await pool.query<TransactionRow[]>(
    `SELECT t.* FROM (${UNION_SQL}) t ${whereSql}
      ORDER BY t.tx_date DESC, t.created_at DESC, t.id DESC
      LIMIT ? OFFSET ?`,
    [...unionParams, ...params, query.limit, offset],
  );

  const total = Number(totals[0].total_count);
  return {
    items: rows.map((row) => ({
      uid: `${row.type}-${row.id}`,
      type: row.type,
      direction: row.direction,
      id: row.id,
      category: row.category,
      amount: Number(row.amount),
      date: row.tx_date,
      description: row.description,
      personName: row.person_name,
    })),
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
    summary: {
      totalIn: round2(Number(totals[0].total_in)),
      totalOut: round2(Number(totals[0].total_out)),
    },
  };
}
