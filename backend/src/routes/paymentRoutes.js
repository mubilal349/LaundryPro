import { Router } from "express";

import {
  createCustomerPayment,
  getCustomerPayments,
  getCustomerPaymentById,
  getAllPayments,
  updatePaymentStatus,
  processPaymentRefund,
} from "../controllers/paymentController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

import { validate } from "../middleware/validateMiddleware.js";

import {
  createPaymentSchema,
  paymentIdSchema,
  adminPaymentsQuerySchema,
  updatePaymentStatusSchema,
  processPaymentRefundSchema,
} from "../validators/paymentValidators.js";

const router = Router();

router.use(requireAuth);

// ==========================================
// CUSTOMER PAYMENT ROUTES
// ==========================================

router.post(
  "/",
  requireRole("CUSTOMER"),
  validate(createPaymentSchema),
  createCustomerPayment,
);

router.get("/my-payments", requireRole("CUSTOMER"), getCustomerPayments);

router.get(
  "/my-payments/:paymentId",
  requireRole("CUSTOMER"),
  validate(paymentIdSchema),
  getCustomerPaymentById,
);

// ==========================================
// ADMIN PAYMENT ROUTES
// ==========================================

router.get(
  "/admin",
  requireRole("ADMIN"),
  validate(adminPaymentsQuerySchema),
  getAllPayments,
);

router.patch(
  "/admin/:paymentId/status",
  requireRole("ADMIN"),
  validate(updatePaymentStatusSchema),
  updatePaymentStatus,
);

router.post(
  "/admin/:paymentId/refunds",
  requireRole("ADMIN"),
  validate(processPaymentRefundSchema),
  processPaymentRefund,
);

export default router;
