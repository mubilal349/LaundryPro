import { notificationService } from "../services/notificationService.js";

export const getMyNotifications = async (req, res) => {
  try {
    const { page, limit, unreadOnly } = req.validated.query;

    const result = await notificationService.getUserNotifications(req.user.id, {
      page,
      limit,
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
    const { notificationId } = req.validated.params;

    const notification = await notificationService.markAsRead(
      req.user.id,
      notificationId,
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
    const { notificationId } = req.validated.params;

    const deleted = await notificationService.deleteNotification(
      req.user.id,
      notificationId,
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
