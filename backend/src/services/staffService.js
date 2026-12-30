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

const ACTIVE_TASK_STATUSES = ["SCHEDULED", "ASSIGNED", "IN_TRANSIT"];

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
            in: ACTIVE_TASK_STATUSES,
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

  // ADMIN: Overall staff statistics
  getAdminOverview: async () => {
    const [
      totalStaff,
      activeStaff,
      inactiveStaff,
      totalTasks,
      completedTasks,
      activeTasks,
      failedTasks,
      cancelledTasks,
    ] = await Promise.all([
      prisma.user.count({
        where: { role: "STAFF" },
      }),

      prisma.user.count({
        where: {
          role: "STAFF",
          isActive: true,
        },
      }),

      prisma.user.count({
        where: {
          role: "STAFF",
          isActive: false,
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId: { not: null },
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId: { not: null },
          status: "COMPLETED",
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId: { not: null },
          status: { in: ACTIVE_TASK_STATUSES },
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId: { not: null },
          status: "FAILED",
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId: { not: null },
          status: "CANCELLED",
        },
      }),
    ]);

    const completionRate =
      totalTasks > 0
        ? Number(((completedTasks / totalTasks) * 100).toFixed(1))
        : 0;

    return {
      totalStaff,
      activeStaff,
      inactiveStaff,
      totalTasks,
      completedTasks,
      activeTasks,
      failedTasks,
      cancelledTasks,
      completionRate,
    };
  },

  // ADMIN: Staff directory
  getAdminStaff: async ({ page, limit, search }) => {
    const where = {
      role: "STAFF",
      ...(search
        ? {
            OR: [
              {
                firstName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                lastName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                email: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };

    const [staff, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          ...staffProfileSelect,
          _count: {
            select: {
              fulfillments: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.user.count({ where }),
    ]);

    return {
      staff: staff.map((member) => ({
        ...member,
        totalTasks: member._count.fulfillments,
        _count: undefined,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  // ADMIN: Individual staff performance
  getAdminStaffPerformance: async (staffId) => {
    const staff = await prisma.user.findFirst({
      where: {
        id: staffId,
        role: "STAFF",
      },
      select: staffProfileSelect,
    });

    if (!staff) {
      return null;
    }

    const performance = await staffService.getPerformance(staffId);

    return {
      staff,
      ...performance,
    };
  },
};
