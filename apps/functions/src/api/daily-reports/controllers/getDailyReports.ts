import { Response, Request, NextFunction } from "express";
import { fetchDailyReports } from "../services";

export const getDailyReports = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const dailyReports = await fetchDailyReports();

    res.status(200).json({
      success: true,
      total: dailyReports.length,
      data: dailyReports,
    });
  } catch (e) {
    next(e);
  }
};
