import express, { Router } from "express";
import {
  getDailyReport,
  getDailyReports,
  getDailyReportPreview,
} from "../controllers";

const router: Router = express.Router();

router.get("/", getDailyReports);
router.get("/:dailyReportId/preview", getDailyReportPreview);
router.get("/:dailyReportId", getDailyReport);

export default router;
