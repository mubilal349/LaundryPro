import apiClient from "./api/apiClient";

const notificationService = {
  // Get paginated notifications
  getNotifications: async (params = {}) => {
    const query = new URLSearchParams();

    if (params.page !== undefined) {
      query.set("page", params.page);
    }

    if (params.limit !== undefined) {
      query.set("limit", params.limit);
    }

    if (params.unreadOnly !== undefined) {
      query.set("unreadOnly", String(params.unreadOnly));
    }

    const queryString = query.toString();

    return apiClient.get(
      `/notifications${queryString ? `?${queryString}` : ""}`,
    );
  },

  // Get unread notification count
  getUnreadCount: () => apiClient.get("/notifications/unread-count"),

  // Mark one notification as read
  markAsRead: (notificationId) =>
    apiClient.patch(`/notifications/${notificationId}/read`),

  // Mark all notifications as read
  markAllAsRead: () => apiClient.patch("/notifications/read-all"),

  // Delete one notification
  deleteNotification: (notificationId) =>
    apiClient.delete(`/notifications/${notificationId}`),

  // Delete all notifications
  deleteAllNotifications: () => apiClient.delete("/notifications/all"),
};

export default notificationService;
