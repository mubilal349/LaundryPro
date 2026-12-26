import { Router } from "express";

import {
  createOrder,
  getCustomerOrders,
  getCustomerOrderById,
  cancelCustomerOrder,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

import { validate } from "../middleware/validateMiddleware.js";

import {
  createOrderSchema,
  orderIdSchema,
  adminOrdersQuerySchema,
  updateOrderStatusSchema,
} from "../validators/orderValidators.js";

const router = Router();

router.use(requireAuth);

// Customer order routes
router.post(
  "/",
  requireRole("CUSTOMER"),
  validate(createOrderSchema),
  createOrder,
);

router.get("/my-orders", requireRole("CUSTOMER"), getCustomerOrders);

router.get(
  "/my-orders/:orderId",
  requireRole("CUSTOMER"),
  validate(orderIdSchema),
  getCustomerOrderById,
);

router.patch(
  "/my-orders/:orderId/cancel",
  requireRole("CUSTOMER"),
  validate(orderIdSchema),
  cancelCustomerOrder,
);

// Admin order routes
router.get(
  "/admin",
  requireRole("ADMIN"),
  validate(adminOrdersQuerySchema),
  getAllOrders,
);

router.patch(
  "/admin/:orderId/status",
  requireRole("ADMIN"),
  validate(updateOrderStatusSchema),
  updateOrderStatus,
);

export default router;
