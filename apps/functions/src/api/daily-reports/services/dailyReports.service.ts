import { Timestamp } from "firebase-admin/firestore";
import { getDailyReportsFirestore } from "./dailyReports.firebase";
import moment from "moment-timezone";
import type {
  DailyReport,
  DailyReportUser,
  DailyReportAssistance,
  DailyReportMember,
  DailyReportResult,
  DailyReportStatus,
} from "../../../globalTypes";

const TIMEZONE = "America/Lima";
const DATE_FORMAT = "DD-MM-YYYY HH:mm";

export const getUserFullName = (user?: DailyReportUser): string =>
  user
    ? [user.firstName, user.paternalSurname, user.maternalSurname]
        .filter(Boolean)
        .join(" ")
        .trim() || "Usuario sin nombre"
    : "Usuario no disponible";

export const fetchDailyReports = async (): Promise<DailyReport[]> => {
  const snapshot = await getDailyReportsFirestore()
    .collection("dailyReports")
    .where("isDeleted", "==", false)
    .get();

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  })) as DailyReport[];
};

export const fetchDailyReport = async (
  id: string
): Promise<DailyReport | null> => {
  const snapshot = await getDailyReportsFirestore()
    .collection("dailyReports")
    .doc(id)
    .get();

  if (!snapshot.exists || snapshot.data()?.isDeleted) return null;

  return { ...snapshot.data(), id: snapshot.id } as DailyReport;
};

export const generateDailyReports = async (
  reports: DailyReport[],
  referenceDate: Date = new Date()
): Promise<DailyReportResult[]> => {
  if (!reports.length) return [];

  const firestore = getDailyReportsFirestore();
  const now = moment(referenceDate).tz(TIMEZONE);

  if (!now.isValid()) throw new Error("Fecha de consulta inválida");

  const start = now.clone().startOf("day").toDate();
  const end = now.toDate();

  const userIds = [...new Set(reports.flatMap((report) => report.userIds))];

  const [usersSnapshot, assistancesSnapshot] = await Promise.all([
    userIds.length
      ? firestore.getAll(
          ...userIds.map((id) => firestore.collection("users").doc(id))
        )
      : Promise.resolve([]),

    firestore
      .collection("assistances")
      .where("isDeleted", "==", false)
      .where("entry.dateTimestamp", ">=", Timestamp.fromDate(start))
      .where("entry.dateTimestamp", "<=", Timestamp.fromDate(end))
      .get(),
  ]);

  const users = usersSnapshot
    .filter((doc) => doc.exists)
    .map((doc) => ({
      ...doc.data(),
      id: doc.id,
    })) as DailyReportUser[];

  const assistances = assistancesSnapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  })) as DailyReportAssistance[];

  const usersMap = new Map(users.map((user) => [user.id, user]));
  const assistancesMap = new Map<string, DailyReportAssistance>();
  const userIdsSet = new Set(userIds);

  for (const assistance of assistances) {
    if (!userIdsSet.has(assistance.userId) || !assistance.entry?.dateTimestamp)
      continue;

    const existing = assistancesMap.get(assistance.userId);
    const currentTime = assistance.entry.dateTimestamp.toMillis();
    const existingTime = existing?.entry?.dateTimestamp.toMillis();

    if (existingTime == null || currentTime > existingTime) {
      assistancesMap.set(assistance.userId, assistance);
    }
  }

  return reports.map((report) => {
    const members: DailyReportMember[] = [...new Set(report.userIds)].map(
      (userId) => {
        const assistance = assistancesMap.get(userId);
        const user = usersMap.get(userId) || assistance?.user;

        const outletDate = assistance?.outlet?.date
          ? moment.tz(assistance.outlet.date, DATE_FORMAT, true, TIMEZONE)
          : null;

        const hasDeparted = !!(
          outletDate?.isValid() && outletDate.isSameOrBefore(now)
        );

        const status: DailyReportStatus = !assistance
          ? "absent"
          : hasDeparted
            ? "departed"
            : "present";

        return {
          userId,
          fullName: getUserFullName(user),
          status,
          entry: assistance?.entry?.date || null,
          outlet: hasDeparted ? assistance?.outlet?.date || null : null,
        };
      }
    );

    members.sort((a, b) => a.fullName.localeCompare(b.fullName, "es"));

    const total = members.length;
    const present = members.filter(
      (member) => member.status === "present"
    ).length;
    const departed = members.filter(
      (member) => member.status === "departed"
    ).length;
    const absent = total - present - departed;

    return {
      id: report.id,
      name: report.name,
      date: now.format("DD/MM/YYYY"),
      time: now.format("hh:mm A"),
      total,
      present,
      departed,
      absent,
      attendancePercentage: total
        ? Number((((present + departed) / total) * 100).toFixed(2))
        : 0,
      members,
    };
  });
};

export const generateDailyReport = async (
  report: DailyReport,
  referenceDate: Date = new Date()
): Promise<DailyReportResult> => {
  const [result] = await generateDailyReports([report], referenceDate);

  return result;
};
