import type {
  DailyReportResult,
  DailyReportStatus,
} from "../../../globalTypes";

export const getNamesByStatus = (
  report: DailyReportResult,
  status: DailyReportStatus
): string[] =>
  report.members
    .filter((member) => member.status === status)
    .map((member) => member.fullName);

const formatNames = (names: string[]): string =>
  names.length
    ? names.map((name, index) => `${index + 1}. ${name}`).join("\n")
    : "Ninguno";

const formatTemplateNames = (names: string[]): string =>
  names.length ? names.join(", ").replace(/\s+/g, " ").trim() : "Ninguno";

export const buildDailyReportMessage = (report: DailyReportResult): string => {
  const present = getNamesByStatus(report, "present");
  const departed = getNamesByStatus(report, "departed");
  const absent = getNamesByStatus(report, "absent");

  return [
    "📋 *PARTE DIARIO - SERVITEC*",
    "",
    `🏢 Área: ${report.name}`,
    `📅 Fecha: ${report.date}`,
    `🕐 Hora: ${report.time}`,
    `👥 Total personal: ${report.total}`,
    "",
    `🟢 *PRESENTES (${report.present})*`,
    formatNames(present),
    "",
    `🟠 *YA SALIERON (${report.departed})*`,
    formatNames(departed),
    "",
    `🔴 *AUSENTES (${report.absent})*`,
    formatNames(absent),
    "",
    `📊 Asistencia del día: ${report.attendancePercentage}%`,
    "",
    "_Reporte generado automáticamente por Servitec Perú._",
  ].join("\n");
};

export const buildDailyReportContentVariables = (
  report: DailyReportResult
) => ({
  "1": report.name.replace(/\s+/g, " ").trim(),
  "2": report.date,
  "3": report.time,
  "4": String(report.total),
  "5": String(report.present),
  "6": formatTemplateNames(getNamesByStatus(report, "present")),
  "7": String(report.departed),
  "8": formatTemplateNames(getNamesByStatus(report, "departed")),
  "9": String(report.absent),
  "10": formatTemplateNames(getNamesByStatus(report, "absent")),
  "11": String(report.attendancePercentage),
});
