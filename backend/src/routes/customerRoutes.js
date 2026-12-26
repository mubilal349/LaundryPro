import { Router } from "express";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

import {
  getCustomerProfile,
  updateCustomerProfile,
  getCustomerAddresses,
  createCustomerAddress,
  updateCustomerAddress,
  deleteCustomerAddress,
  setDefaultCustomerAddress,
} from "../controllers/customerController.js";

const router = Router();

// Customer routes require authentication and CUSTOMER role.
router.use(requireAuth, requireRole("CUSTOMER"));

// Customer profile
router.get("/me", getCustomerProfile);
router.patch("/me", updateCustomerProfile);

// Customer addresses
router.get("/me/addresses", getCustomerAddresses);
router.post("/me/addresses", createCustomerAddress);
router.patch("/me/addresses/:addressId", updateCustomerAddress);
router.delete("/me/addresses/:addressId", deleteCustomerAddress);
router.patch("/me/addresses/:addressId/default", setDefaultCustomerAddress);

export default router;
