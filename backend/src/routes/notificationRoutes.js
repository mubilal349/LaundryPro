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

const router = Router();

router.use(requireAuth);

// Notification listing and unread count
router.get("/", getMyNotifications);
router.get("/unread-count", getUnreadNotificationCount);

// Read operations
router.patch("/read-all", markAllNotificationsAsRead);
router.patch("/:notificationId/read", markNotificationAsRead);

// Delete operations
router.delete("/all", deleteAllNotifications);
router.delete("/:notificationId", deleteNotification);

export default router;
