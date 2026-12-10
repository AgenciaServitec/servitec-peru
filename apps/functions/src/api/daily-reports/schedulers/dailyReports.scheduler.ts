import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import {
  DAILY_REPORT_ID,
  fetchDailyReports,
  generateDailyReports,
  sendDailyReportWhatsapp,
  reserveDailyReportDelivery,
  completeDailyReportDelivery,
  failDailyReportDelivery,
  getTwilioConfig,
  isDailyReportsDryRun,
} from "../services";

export const sendScheduledDailyReports = onSchedule(
  {
    schedule: "0 11,13,17 * * *",
    timeZone: "America/Lima",
    region: "us-central1",
    memory: "256MiB",
    timeoutSeconds: 120,
    maxInstances: 1,
    retryCount: 0,
  },
  async (event) => {
    const dryRun = isDailyReportsDryRun();
    const scheduledDate = new Date(event.scheduleTime);

    if (Number.isNaN(scheduledDate.getTime())) {
      throw new Error("Horario de ejecución inválido");
    }

    const scheduledTime = scheduledDate.toISOString();
    const config = dryRun ? null : getTwilioConfig();

    logger.info("「Daily Reports」Initialize", {
      scheduledTime,
      dryRun,
    });

    const dailyReports = (await fetchDailyReports()).filter(
      (dailyReport) => dailyReport.id === DAILY_REPORT_ID
    );

    if (!dailyReports.length) {
      throw new Error(
        `Parte diario no encontrado o inactivo: ${DAILY_REPORT_ID}`
      );
    }

    const reports = await generateDailyReports(dailyReports, scheduledDate);

    let sent = 0;
    let simulated = 0;
    let skipped = 0;
    let failed = 0;

    for (const report of reports) {
      let deliveryId: string | null = null;
      let messageAccepted = false;

      try {
        if (dryRun) {
          await sendDailyReportWhatsapp(report, true);
          simulated++;
          continue;
        }

        const delivery = await reserveDailyReportDelivery(
          report,
          scheduledTime,
          config!.whatsappTo
        );

        if (!delivery) {
          skipped++;

          logger.warn("「Daily Reports」Duplicate skipped", {
            reportId: report.id,
            scheduledTime,
          });

          continue;
        }

        deliveryId = delivery.id;

        const response = await sendDailyReportWhatsapp(report, false);

        messageAccepted = true;
        sent++;

        await completeDailyReportDelivery(
          deliveryId,
          response.messageSid,
          response.status
        );

        logger.info("「Daily Reports」Submitted", {
          reportId: report.id,
          messageSid: response.messageSid,
          status: response.status,
        });
      } catch (error) {
        failed++;

        if (deliveryId && !messageAccepted) {
          try {
            await failDailyReportDelivery(deliveryId, error);
          } catch (deliveryError) {
            logger.error(
              "「Daily Reports」Delivery record error",
              deliveryError
            );
          }
        }

        logger.error("「Daily Reports」Error", {
          reportId: report.id,
          messageAccepted,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    logger.info("「Daily Reports」Finished", {
      total: reports.length,
      sent,
      simulated,
      skipped,
      failed,
    });

    if (failed > 0) {
      throw new Error(
        `${failed} partes diarios no pudieron procesarse completamente`
      );
    }
  }
);
