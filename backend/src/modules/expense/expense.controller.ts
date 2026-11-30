import type { Request, Response } from "express";
import { currentUserId } from "../../middleware/auth.middleware";
import { parse } from "../../middleware/validate.middleware";
import { sendMessage, sendOk } from "../../utils/response";
import { idParamSchema } from "../../utils/schemas";
import * as service from "./expense.service";
import { expenseListQuerySchema, type ExpenseInput } from "./expense.validation";

export async function list(req: Request, res: Response) {
  const query = parse(expenseListQuerySchema, req.query);
  sendOk(res, await service.listExpenses(currentUserId(req), query));
}

export async function create(req: Request, res: Response) {
  sendOk(res, await service.createExpense(currentUserId(req), req.body as ExpenseInput), 201);
}

export async function update(req: Request, res: Response) {
  const { id } = parse(idParamSchema, req.params);
  sendOk(res, await service.updateExpense(currentUserId(req), id, req.body as ExpenseInput));
}

export async function remove(req: Request, res: Response) {
  const { id } = parse(idParamSchema, req.params);
  await service.deleteExpense(currentUserId(req), id);
  sendMessage(res, "Pengeluaran dihapus");
}
