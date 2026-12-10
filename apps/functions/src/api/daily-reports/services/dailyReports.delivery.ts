import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getDailyReportsFirestore } from "./dailyReports.firebase";
import type { DailyReportResult } from "../../../globalTypes";

const getDeliveryId = (
  reportId: string,
  scheduledTime: string,
  recipient: string
): string =>
  createHash("sha256")
    .update(`${reportId}|${scheduledTime}|${recipient}`)
    .digest("hex");

export const reserveDailyReportDelivery = async (
  report: DailyReportResult,
  scheduledTime: string,
  recipient: string
) => {
  const firestore = getDailyReportsFirestore();
  const id = getDeliveryId(report.id, scheduledTime, recipient);
  const ref = firestore.collection("dailyReportDeliveries").doc(id);

  const reserved = await firestore.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (snapshot.exists) return false;

    transaction.set(ref, {
      id,
      dailyReportId: report.id,
      reportName: report.name,
      scheduledTime,
      recipient,
      status: "processing",
      total: report.total,
      present: report.present,
      departed: report.departed,
      absent: report.absent,
      attendancePercentage: report.attendancePercentage,
      createAt: FieldValue.serverTimestamp(),
      updateAt: FieldValue.serverTimestamp(),
    });

    return true;
  });

  return reserved ? ref : null;
};

export const completeDailyReportDelivery = async (
  deliveryId: string,
  messageSid: string | null,
  status: string
): Promise<void> => {
  await getDailyReportsFirestore()
    .collection("dailyReportDeliveries")
    .doc(deliveryId)
    .update({
      status: "submitted",
      messageSid,
      twilioStatus: status,
      updateAt: FieldValue.serverTimestamp(),
    });
};

export const failDailyReportDelivery = async (
  deliveryId: string,
  error: unknown
): Promise<void> => {
  await getDailyReportsFirestore()
    .collection("dailyReportDeliveries")
    .doc(deliveryId)
    .update({
      status: "failed",
      error: error instanceof Error ? error.message : "Error desconocido",
      updateAt: FieldValue.serverTimestamp(),
    });
};
