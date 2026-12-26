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

const router = Router();

// Customer order routes
router.use(requireAuth);

router.post("/", createOrder);
router.get("/my-orders", getCustomerOrders);
router.get("/my-orders/:orderId", getCustomerOrderById);
router.patch("/my-orders/:orderId/cancel", cancelCustomerOrder);

// Admin order routes
router.get("/admin", requireRole("ADMIN"), getAllOrders);
router.patch("/admin/:orderId/status", requireRole("ADMIN"), updateOrderStatus);

export default router;
