import { Router } from "express";

import {
  getDashboardOverview,
  getOrderStatistics,
  getRevenueReport,
  getPopularServices,
  getStaffPerformance,
} from "../controllers/analyticsController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole("ADMIN"));

router.get("/overview", getDashboardOverview);
router.get("/orders", getOrderStatistics);
router.get("/revenue", getRevenueReport);
router.get("/popular-services", getPopularServices);
router.get("/staff-performance", getStaffPerformance);

export default router;
