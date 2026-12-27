import { Router } from "express";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";

import {
  customerReadSchema,
  updateCustomerProfileSchema,
  createCustomerAddressSchema,
  updateCustomerAddressSchema,
  customerAddressIdSchema,
  customerAddressActionSchema,
} from "../validators/customerValidators.js";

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

router.use(requireAuth, requireRole("CUSTOMER"));

// Customer profile
router.get("/me", validate(customerReadSchema), getCustomerProfile);

router.patch(
  "/me",
  validate(updateCustomerProfileSchema),
  updateCustomerProfile,
);

// Customer addresses
router.get("/me/addresses", validate(customerReadSchema), getCustomerAddresses);

router.post(
  "/me/addresses",
  validate(createCustomerAddressSchema),
  createCustomerAddress,
);

router.patch(
  "/me/addresses/:addressId",
  validate(updateCustomerAddressSchema),
  updateCustomerAddress,
);

router.delete(
  "/me/addresses/:addressId",
  validate(customerAddressIdSchema),
  deleteCustomerAddress,
);

router.patch(
  "/me/addresses/:addressId/default",
  validate(customerAddressActionSchema),
  setDefaultCustomerAddress,
);

export default router;
