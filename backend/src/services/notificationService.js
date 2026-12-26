import { prisma } from "../config/prisma.js";

export const notificationService = {
  createNotification: async ({
    userId,
    title,
    message,
    type = "GENERAL",
    link = null,
    metadata = null,
  }) => {
    return prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type,
        link,
        metadata,
      },
    });
  },

  getUserNotifications: async (
    userId,
    { page = 1, limit = 20, unreadOnly = false } = {},
  ) => {
    const skip = (page - 1) * limit;

    const where = {
      userId,
      ...(unreadOnly ? { isRead: false } : {}),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),

      prisma.notification.count({ where }),

      prisma.notification.count({
        where: {
          userId,
          isRead: false,
        },
      }),
    ]);

    return {
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      unreadCount,
    };
  },

  getUnreadCount: async (userId) => {
    return prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });
  },

  markAsRead: async (userId, notificationId) => {
    const notification = await prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) return null;

    if (notification.isRead) return notification;

    return prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  },

  markAllAsRead: async (userId) => {
    return prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });
  },

  deleteNotification: async (userId, notificationId) => {
    const result = await prisma.notification.deleteMany({
      where: {
        id: notificationId,
        userId,
      },
    });

    return result.count > 0;
  },

  deleteAllNotifications: async (userId) => {
    return prisma.notification.deleteMany({
      where: { userId },
    });
  },
};
