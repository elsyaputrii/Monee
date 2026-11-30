import type { Request, Response } from "express";
import { currentUserId } from "../../middleware/auth.middleware";
import { parse } from "../../middleware/validate.middleware";
import { currentMonth } from "../../utils/date";
import { sendOk } from "../../utils/response";
import * as service from "./report.service";
import { monthlyReportQuerySchema, yearlyReportQuerySchema } from "./report.validation";

export async function monthly(req: Request, res: Response) {
  const { month } = parse(monthlyReportQuerySchema, req.query);
  sendOk(res, await service.getMonthlyReport(currentUserId(req), month ?? currentMonth()));
}

export async function yearly(req: Request, res: Response) {
  const { year } = parse(yearlyReportQuerySchema, req.query);
  const targetYear = year ?? Number(currentMonth().slice(0, 4));
  sendOk(res, await service.getYearlyReport(currentUserId(req), targetYear));
}
