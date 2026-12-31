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

import {
  requestFulfillmentOtp,
  verifyFulfillmentOtp,
} from "../controllers/fulfillmentOtpController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

import { validate } from "../middleware/validateMiddleware.js";

import {
  fulfillmentIdSchema,
  adminFulfillmentsQuerySchema,
  createFulfillmentSchema,
  assignStaffSchema,
  updateFulfillmentScheduleSchema,
  updateFulfillmentStatusSchema,
  requestFulfillmentOtpSchema,
  verifyFulfillmentOtpSchema,
} from "../validators/fulfillmentValidators.js";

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
  validate(fulfillmentIdSchema),
  getCustomerFulfillmentById,
);

// Customer requests or regenerates their pickup/delivery OTP.
router.post(
  "/my-fulfillments/:fulfillmentId/otp",
  requireRole("CUSTOMER"),
  validate(requestFulfillmentOtpSchema),
  requestFulfillmentOtp,
);

// Staff routes
router.get("/staff/my-tasks", requireRole("STAFF"), getStaffFulfillments);

// Assigned staff verifies the customer's OTP.
router.post(
  "/staff/:fulfillmentId/verify-otp",
  requireRole("STAFF"),
  validate(verifyFulfillmentOtpSchema),
  verifyFulfillmentOtp,
);

router.patch(
  "/staff/:fulfillmentId/status",
  requireRole("STAFF"),
  validate(updateFulfillmentStatusSchema),
  updateFulfillmentStatus,
);

// Admin routes
router.get(
  "/admin",
  requireRole("ADMIN"),
  validate(adminFulfillmentsQuerySchema),
  getAllFulfillments,
);

router.post(
  "/admin",
  requireRole("ADMIN"),
  validate(createFulfillmentSchema),
  createFulfillment,
);

router.patch(
  "/admin/:fulfillmentId/assign",
  requireRole("ADMIN"),
  validate(assignStaffSchema),
  assignStaff,
);

router.patch(
  "/admin/:fulfillmentId/schedule",
  requireRole("ADMIN"),
  validate(updateFulfillmentScheduleSchema),
  updateSchedule,
);

router.patch(
  "/admin/:fulfillmentId/status",
  requireRole("ADMIN"),
  validate(updateFulfillmentStatusSchema),
  updateFulfillmentStatus,
);

export default router;
