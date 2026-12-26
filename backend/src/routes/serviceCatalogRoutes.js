import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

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
  getAdminCategories,
);

router.get("/admin", requireAuth, requireRole("ADMIN"), getAdminServices);

// Category routes
router.get("/categories", getCategories);
router.get("/categories/:categoryId", getCategoryById);

router.post("/categories", requireAuth, requireRole("ADMIN"), createCategory);

router.patch(
  "/categories/:categoryId",
  requireAuth,
  requireRole("ADMIN"),
  updateCategory,
);

router.delete(
  "/categories/:categoryId",
  requireAuth,
  requireRole("ADMIN"),
  deleteCategory,
);

// Public service routes
router.get("/", getServices);
router.get("/:serviceId", getServiceById);

// Admin service management
router.post("/", requireAuth, requireRole("ADMIN"), createService);

router.patch("/:serviceId", requireAuth, requireRole("ADMIN"), updateService);

router.delete(
  "/:serviceId",
  requireAuth,
  requireRole("ADMIN"),
  deactivateService,
);

export default router;
