import { Router } from "express";

import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";

import {
  serviceCatalogReadSchema,
  categoryIdSchema,
  createCategorySchema,
  updateCategorySchema,
  serviceIdSchema,
  createServiceSchema,
  updateServiceSchema,
  serviceListSchema,
} from "../validators/serviceCatalogValidators.js";

import {
  getCategories,
  getCategoryById,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getServices,
  getServiceById,
  getAdminServices,
  createService,
  updateService,
  deactivateService,
} from "../controllers/serviceCatalogController.js";

const router = Router();

// Admin routes — keep these before dynamic routes.
router.get(
  "/admin/categories",
  requireAuth,
  requireRole("ADMIN"),
  validate(serviceCatalogReadSchema),
  getAdminCategories,
);

router.get(
  "/admin",
  requireAuth,
  requireRole("ADMIN"),
  validate(serviceListSchema),
  getAdminServices,
);

// Category routes
router.get("/categories", validate(serviceCatalogReadSchema), getCategories);

router.get(
  "/categories/:categoryId",
  validate(categoryIdSchema),
  getCategoryById,
);

router.post(
  "/categories",
  requireAuth,
  requireRole("ADMIN"),
  validate(createCategorySchema),
  createCategory,
);

router.patch(
  "/categories/:categoryId",
  requireAuth,
  requireRole("ADMIN"),
  validate(updateCategorySchema),
  updateCategory,
);

router.delete(
  "/categories/:categoryId",
  requireAuth,
  requireRole("ADMIN"),
  validate(categoryIdSchema),
  deleteCategory,
);

// Public service routes
router.get("/", validate(serviceListSchema), getServices);

router.get("/:serviceId", validate(serviceIdSchema), getServiceById);

// Admin service management
router.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  validate(createServiceSchema),
  createService,
);

router.patch(
  "/:serviceId",
  requireAuth,
  requireRole("ADMIN"),
  validate(updateServiceSchema),
  updateService,
);

router.delete(
  "/:serviceId",
  requireAuth,
  requireRole("ADMIN"),
  validate(serviceIdSchema),
  deactivateService,
);

export default router;
