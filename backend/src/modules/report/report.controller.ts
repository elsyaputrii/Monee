import type { Request, Response } from "express";
import { currentUserId } from "../../middleware/auth.middleware";
import { parse } from "../../middleware/validate.middleware";
import { currentMonth } from "../../utils/date";
import { sendOk } from "../../utils/response";
import * as service from "./report.service";
import { exportReport } from "./report.export";
import {
  exportReportQuerySchema,
  monthlyReportQuerySchema,
  yearlyReportQuerySchema,
} from "./report.validation";

export async function monthly(req: Request, res: Response) {
  const { month } = parse(monthlyReportQuerySchema, req.query);
  sendOk(res, await service.getMonthlyReport(currentUserId(req), month ?? currentMonth()));
}

export async function yearly(req: Request, res: Response) {
  const { year } = parse(yearlyReportQuerySchema, req.query);
  const targetYear = year ?? Number(currentMonth().slice(0, 4));
  sendOk(res, await service.getYearlyReport(currentUserId(req), targetYear));
}

/** Unduh laporan sebagai file Excel (.xlsx) atau PDF. */
export async function download(req: Request, res: Response) {
  const query = parse(exportReportQuerySchema, req.query);
  const userId = currentUserId(req);

  const target =
    query.period === "year"
      ? { period: "year" as const, year: query.year ?? Number(currentMonth().slice(0, 4)) }
      : { period: "month" as const, month: query.month ?? currentMonth() };

  const file = await exportReport(userId, target, query.format);

  res.setHeader("Content-Type", file.contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
  res.setHeader("Content-Length", String(file.buffer.length));
  res.setHeader("Cache-Control", "no-store");
  res.send(file.buffer);
}