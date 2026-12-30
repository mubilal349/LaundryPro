import { prisma } from "../config/prisma.js";

const staffProfileSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  imageUrl: true,
  role: true,
  isActive: true,
  createdAt: true,
};

export const staffService = {
  getProfile: async (staffId) => {
    return prisma.user.findUnique({
      where: {
        id: staffId,
        role: "STAFF",
      },
      select: staffProfileSelect,
    });
  },

  getPerformance: async (staffId) => {
    const assignedStaffId = staffId;

    const [
      totalTasks,
      completedTasks,
      activeTasks,
      failedTasks,
      cancelledTasks,
      completedPickups,
      completedDeliveries,
      recentTasks,
    ] = await Promise.all([
      prisma.orderFulfillment.count({
        where: { assignedStaffId },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId,
          status: "COMPLETED",
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId,
          status: {
            in: ["SCHEDULED", "ASSIGNED", "IN_TRANSIT"],
          },
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId,
          status: "FAILED",
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId,
          status: "CANCELLED",
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId,
          type: "PICKUP",
          status: "COMPLETED",
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId,
          type: "DELIVERY",
          status: "COMPLETED",
        },
      }),

      prisma.orderFulfillment.findMany({
        where: { assignedStaffId },
        select: {
          id: true,
          type: true,
          status: true,
          scheduledAt: true,
          completedAt: true,
          notes: true,
          order: {
            select: {
              id: true,
              orderNumber: true,
              status: true,
            },
          },
          address: {
            select: {
              addressLine1: true,
              city: true,
            },
          },
        },
        orderBy: {
          updatedAt: "desc",
        },
        take: 10,
      }),
    ]);

    const completionRate =
      totalTasks > 0
        ? Number(((completedTasks / totalTasks) * 100).toFixed(1))
        : 0;

    return {
      summary: {
        totalTasks,
        completedTasks,
        activeTasks,
        failedTasks,
        cancelledTasks,
        completedPickups,
        completedDeliveries,
        completionRate,
      },
      recentTasks,
    };
  },
};
