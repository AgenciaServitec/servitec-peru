import { Response, Request, NextFunction } from "express";
import {
  fetchDailyReport,
  generateDailyReport,
  buildDailyReportMessage,
  buildDailyReportContentVariables,
} from "../services";

export const getDailyReportPreview = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { dailyReportId } = req.params;
    const dailyReport = await fetchDailyReport(String(dailyReportId));

    if (!dailyReport) {
      res.status(404).json({
        success: false,
        message: "Parte diario no encontrado",
      });
      return;
    }

    const report = await generateDailyReport(dailyReport);

    res.status(200).json({
      success: true,
      data: {
        report,
        message: buildDailyReportMessage(report),
        contentVariables: buildDailyReportContentVariables(report),
      },
    });
  } catch (e) {
    next(e);
  }
};
