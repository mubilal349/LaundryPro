import { notificationService } from "../services/notificationService.js";

const getPagination = (query) => {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    return null;
  }

  return { page, limit };
};

export const getMyNotifications = async (req, res) => {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid pagination. Page must be positive and limit must be between 1 and 100.",
      });
    }

    const unreadOnly =
      req.validated?.query?.unreadOnly ?? req.query.unreadOnly === "true";

    const result = await notificationService.getUserNotifications(req.user.id, {
      ...pagination,
      unreadOnly,
    });

    return res.status(200).json({
      success: true,
      message: "Notifications retrieved successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications.",
    });
  }
};

export const getUnreadNotificationCount = async (req, res) => {
  try {
    const unreadCount = await notificationService.getUnreadCount(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Unread notification count retrieved successfully.",
      data: { unreadCount },
    });
  } catch (error) {
    console.error("Unread notification count error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve unread notification count.",
    });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await notificationService.markAsRead(
      req.user.id,
      req.params.notificationId,
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: { notification },
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const result = await notificationService.markAllAsRead(req.user.id);

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      data: { updatedCount: result.count },
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notifications.",
    });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const deleted = await notificationService.deleteNotification(
      req.user.id,
      req.params.notificationId,
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete notification.",
    });
  }
};

export const deleteAllNotifications = async (req, res) => {
  try {
    const result = await notificationService.deleteAllNotifications(
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message: "All notifications deleted successfully.",
      data: { deletedCount: result.count },
    });
  } catch (error) {
    console.error("Delete all notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete notifications.",
    });
  }
};
