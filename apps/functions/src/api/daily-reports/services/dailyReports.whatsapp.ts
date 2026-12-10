import twilio from "twilio";
import { logger } from "firebase-functions";
import type { DailyReportResult } from "../../../globalTypes";
import { getTwilioConfig } from "./dailyReports.config";
import { buildDailyReportContentVariables } from "./dailyReports.message";

export const sendDailyReportWhatsapp = async (
  report: DailyReportResult,
  dryRun = true
) => {
  const contentVariables = buildDailyReportContentVariables(report);

  if (dryRun) {
    logger.info("「WhatsApp」Dry run", {
      reportId: report.id,
      reportName: report.name,
    });

    return {
      messageSid: null,
      status: "simulated",
    };
  }

  const config = getTwilioConfig();
  const client = twilio(config.accountSid, config.authToken);

  const response = await client.messages.create({
    from: config.whatsappFrom,
    to: config.whatsappTo,
    contentSid: config.contentSid,
    contentVariables: JSON.stringify(contentVariables),
  });

  logger.info("「WhatsApp」Message submitted", {
    reportId: report.id,
    messageSid: response.sid,
    status: response.status,
  });

  return {
    messageSid: response.sid,
    status: response.status,
  };
};
