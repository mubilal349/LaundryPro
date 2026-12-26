import { Router } from "express";

import {
  createCustomerPayment,
  getCustomerPayments,
  getCustomerPaymentById,
  getAllPayments,
  updatePaymentStatus,
} from "../controllers/paymentController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);

// Customer payment routes
router.post("/", requireRole("CUSTOMER"), createCustomerPayment);
router.get("/my-payments", requireRole("CUSTOMER"), getCustomerPayments);
router.get(
  "/my-payments/:paymentId",
  requireRole("CUSTOMER"),
  getCustomerPaymentById,
);

// Admin payment routes
router.get("/admin", requireRole("ADMIN"), getAllPayments);
router.patch(
  "/admin/:paymentId/status",
  requireRole("ADMIN"),
  updatePaymentStatus,
);

export default router;
