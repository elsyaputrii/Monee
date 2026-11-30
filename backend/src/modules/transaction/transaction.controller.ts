import type { Request, Response } from "express";
import { currentUserId } from "../../middleware/auth.middleware";
import { parse } from "../../middleware/validate.middleware";
import { sendOk } from "../../utils/response";
import * as service from "./transaction.service";
import { transactionQuerySchema } from "./transaction.validation";

export async function list(req: Request, res: Response) {
  const query = parse(transactionQuerySchema, req.query);
  sendOk(res, await service.listTransactions(currentUserId(req), query));
}
