import { Router } from "express";

import {
  getMyNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
} from "../controllers/notificationController.js";

import { requireAuth } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";

import {
  notificationListSchema,
  notificationIdSchema,
  notificationActionSchema,
} from "../validators/notificationValidators.js";

const router = Router();

router.use(requireAuth);

// Notification listing and unread count
router.get("/", validate(notificationListSchema), getMyNotifications);

router.get(
  "/unread-count",
  validate(notificationActionSchema),
  getUnreadNotificationCount,
);

// Read operations
router.patch(
  "/read-all",
  validate(notificationActionSchema),
  markAllNotificationsAsRead,
);

router.patch(
  "/:notificationId/read",
  validate(notificationIdSchema),
  markNotificationAsRead,
);

// Delete operations
router.delete(
  "/all",
  validate(notificationActionSchema),
  deleteAllNotifications,
);

router.delete(
  "/:notificationId",
  validate(notificationIdSchema),
  deleteNotification,
);

export default router;
