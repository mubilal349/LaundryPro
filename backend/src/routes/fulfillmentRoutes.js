import { Router } from "express";

import {
  getCustomerFulfillments,
  getCustomerFulfillmentById,
  getAllFulfillments,
  getStaffFulfillments,
  createFulfillment,
  assignStaff,
  updateSchedule,
  updateFulfillmentStatus,
} from "../controllers/fulfillmentController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);

// Customer routes
router.get(
  "/my-fulfillments",
  requireRole("CUSTOMER"),
  getCustomerFulfillments,
);

router.get(
  "/my-fulfillments/:fulfillmentId",
  requireRole("CUSTOMER"),
  getCustomerFulfillmentById,
);

// Staff routes
router.get("/staff/my-tasks", requireRole("STAFF"), getStaffFulfillments);

router.patch(
  "/staff/:fulfillmentId/status",
  requireRole("STAFF"),
  updateFulfillmentStatus,
);

// Admin routes
router.get("/admin", requireRole("ADMIN"), getAllFulfillments);

router.post("/admin", requireRole("ADMIN"), createFulfillment);

router.patch("/admin/:fulfillmentId/assign", requireRole("ADMIN"), assignStaff);

router.patch(
  "/admin/:fulfillmentId/schedule",
  requireRole("ADMIN"),
  updateSchedule,
);

router.patch(
  "/admin/:fulfillmentId/status",
  requireRole("ADMIN"),
  updateFulfillmentStatus,
);

export default router;
