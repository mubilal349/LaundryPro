import { Router } from "express";

import {
  createCustomerPayment,
  getCustomerPayments,
  getCustomerPaymentById,
  getAllPayments,
  updatePaymentStatus,
} from "../controllers/paymentController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

import { validate } from "../middleware/validateMiddleware.js";

import {
  createPaymentSchema,
  paymentIdSchema,
  adminPaymentsQuerySchema,
  updatePaymentStatusSchema,
} from "../validators/paymentValidators.js";

const router = Router();

router.use(requireAuth);

// Customer payment routes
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

// Admin payment routes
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

export default router;
