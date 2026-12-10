import { Response, Request, NextFunction } from "express";
import { fetchDailyReport, generateDailyReport } from "../services";

export const getDailyReport = async (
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

    const result = await generateDailyReport(dailyReport);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (e) {
    next(e);
  }
};
