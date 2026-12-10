import { fetchAssistancesByDate } from "../../../firebase/collections";
import type {
  Assistance,
  DailyReport,
  DailyReportAttendance,
  DailyReportResult,
  User,
} from "../../../globalTypes.ts";

export const verifyDailyReport = async (
  dailyReport: DailyReport,
  date: string,
  users: User[]
): Promise<DailyReportResult> => {
  const userIds = [...new Set(dailyReport.userIds)];
  const userIdsSet = new Set(userIds);
  const assistances = await fetchAssistancesByDate(date);

  const usersMap = new Map(users.map((user) => [user.id, user]));
  const assistancesMap = new Map<string, Assistance>();

  for (const assistance of assistances) {
    if (!userIdsSet.has(assistance.userId) || !assistance.entry?.date) continue;

    const existing = assistancesMap.get(assistance.userId);
    const currentTime = assistance.entry.dateTimestamp.toMillis();
    const existingTime = existing?.entry?.dateTimestamp.toMillis();

    if (existingTime == null || currentTime > existingTime) {
      assistancesMap.set(assistance.userId, assistance);
    }
  }

  const attendanceUsers: DailyReportAttendance[] = userIds.map((userId) => {
    const assistance = assistancesMap.get(userId) || null;

    return {
      userId,
      user: usersMap.get(userId) || assistance?.user || null,
      status: !assistance
        ? "absent"
        : assistance.outlet?.date
          ? "departed"
          : "present",
      assistance,
    };
  });

  const total = attendanceUsers.length;
  const present = attendanceUsers.filter(
    (user) => user.status === "present"
  ).length;
  const departed = attendanceUsers.filter(
    (user) => user.status === "departed"
  ).length;
  const absent = total - present - departed;

  return {
    date,
    total,
    present,
    departed,
    absent,
    attendancePercentage: total ? ((present + departed) / total) * 100 : 0,
    users: attendanceUsers,
  };
};

export const getUserFullName = (user: User | null): string =>
  user
    ? [user.firstName, user.paternalSurname, user.maternalSurname]
        .filter(Boolean)
        .join(" ")
    : "Usuario no disponible";
