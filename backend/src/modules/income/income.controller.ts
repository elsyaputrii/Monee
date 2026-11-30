import type { Request, Response } from "express";
import { currentUserId } from "../../middleware/auth.middleware";
import { parse } from "../../middleware/validate.middleware";
import { sendMessage, sendOk } from "../../utils/response";
import { idParamSchema } from "../../utils/schemas";
import * as service from "./income.service";
import { incomeListQuerySchema, type IncomeInput } from "./income.validation";

export async function list(req: Request, res: Response) {
  const query = parse(incomeListQuerySchema, req.query);
  sendOk(res, await service.listIncome(currentUserId(req), query));
}

export async function create(req: Request, res: Response) {
  sendOk(res, await service.createIncome(currentUserId(req), req.body as IncomeInput), 201);
}

export async function update(req: Request, res: Response) {
  const { id } = parse(idParamSchema, req.params);
  sendOk(res, await service.updateIncome(currentUserId(req), id, req.body as IncomeInput));
}

export async function remove(req: Request, res: Response) {
  const { id } = parse(idParamSchema, req.params);
  await service.deleteIncome(currentUserId(req), id);
  sendMessage(res, "Pemasukan dihapus");
}
