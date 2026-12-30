import { Router } from "express";

import {
  getStaffProfile,
  getStaffPerformance,
} from "../controllers/staffController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole("STAFF"));

router.get("/profile", getStaffProfile);

router.get("/performance", getStaffPerformance);

export default router;
