import { Router } from "express";

import {
  getDashboardOverview,
  getOrderStatistics,
  getRevenueReport,
  getPopularServices,
  getStaffPerformance,
} from "../controllers/analyticsController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";

import {
  analyticsQuerySchema,
  revenueReportSchema,
} from "../validators/analyticsValidators.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole("ADMIN"));

router.get("/overview", validate(analyticsQuerySchema), getDashboardOverview);

router.get("/orders", validate(analyticsQuerySchema), getOrderStatistics);

router.get("/revenue", validate(revenueReportSchema), getRevenueReport);

router.get(
  "/popular-services",
  validate(analyticsQuerySchema),
  getPopularServices,
);

router.get(
  "/staff-performance",
  validate(analyticsQuerySchema),
  getStaffPerformance,
);

export default router;
