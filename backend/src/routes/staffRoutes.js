import { Router } from "express";

import {
  getStaffProfile,
  getStaffPerformance,
  getAdminStaff,
  getAdminStaffOverview,
  getAdminStaffPerformance,
} from "../controllers/staffController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);

// Personal staff endpoints
router.get("/profile", requireRole("STAFF"), getStaffProfile);

router.get("/performance", requireRole("STAFF"), getStaffPerformance);

// Admin staff management endpoints
router.get("/admin/overview", requireRole("ADMIN"), getAdminStaffOverview);

router.get("/admin", requireRole("ADMIN"), getAdminStaff);

router.get(
  "/admin/:staffId/performance",
  requireRole("ADMIN"),
  getAdminStaffPerformance,
);

export default router;
