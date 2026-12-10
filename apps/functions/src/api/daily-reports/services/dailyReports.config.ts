export const DAILY_REPORT_ID = "IgsqpPaXkzBfJ31ExW2U";

const getRequiredEnv = (key: string): string => {
  const value = process.env[key]?.trim();

  if (!value) {
    throw new Error(`Variable de entorno no configurada: ${key}`);
  }

  return value;
};

export const getTwilioConfig = () => ({
  accountSid: getRequiredEnv("TWILIO_ACCOUNT_SID"),
  authToken: getRequiredEnv("TWILIO_AUTH_TOKEN"),
  whatsappFrom: getRequiredEnv("TWILIO_WHATSAPP_FROM"),
  whatsappTo: getRequiredEnv("TWILIO_WHATSAPP_TO"),
  contentSid: getRequiredEnv("TWILIO_CONTENT_SID"),
});

export const isDailyReportsDryRun = (): boolean =>
  process.env.FUNCTIONS_EMULATOR === "true" ||
  process.env.DAILY_REPORTS_DRY_RUN !== "false";
