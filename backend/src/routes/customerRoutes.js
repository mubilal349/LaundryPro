import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware.js";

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

// All customer routes require authentication.
router.use(requireAuth);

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
