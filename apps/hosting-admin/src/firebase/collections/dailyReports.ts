import { firestore } from "../index";
import { fetchCollection, fetchDocument } from "../firestore";
import type { DailyReport } from "../../globalTypes.ts";

export const dailyReportsRef = firestore.collection("dailyReports");

export const getDailyReportId = (): string => dailyReportsRef.doc().id;

export const fetchDailyReport = async (
  id: string
): Promise<DailyReport | undefined> =>
  fetchDocument<DailyReport>(dailyReportsRef.doc(id));

export const fetchDailyReports = async (): Promise<DailyReport[] | undefined> =>
  fetchCollection<DailyReport>(dailyReportsRef.where("isDeleted", "==", false));

export const addDailyReport = async (dailyReport: DailyReport) =>
  dailyReportsRef.doc(dailyReport.id).set(dailyReport);

export const updateDailyReport = async (
  dailyReportId: string,
  dailyReport: Partial<DailyReport>
) => dailyReportsRef.doc(dailyReportId).update(dailyReport);

export const deleteDailyReport = async (
  dailyReportId: string,
  props: Pick<DailyReport, "updateAt" | "updateBy">
) =>
  updateDailyReport(dailyReportId, {
    ...props,
    isDeleted: true,
  });
