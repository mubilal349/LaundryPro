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

const getWorkloadLevel = (activeTasks) => {
  if (activeTasks >= 6) return "HEAVY";
  if (activeTasks >= 3) return "MODERATE";
  return "LIGHT";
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

  // ADMIN: Current workload of all active staff members
  getAdminWorkload: async () => {
    const staffMembers = await prisma.user.findMany({
      where: {
        role: "STAFF",
        isActive: true,
      },
      select: staffProfileSelect,
      orderBy: {
        firstName: "asc",
      },
    });

    if (staffMembers.length === 0) {
      return {
        staff: [],
        summary: {
          totalStaff: 0,
          totalActiveTasks: 0,
          lightWorkload: 0,
          moderateWorkload: 0,
          heavyWorkload: 0,
          unassignedTasks: 0,
        },
      };
    }

    const staffIds = staffMembers.map((member) => member.id);

    const [taskGroups, unassignedTasks] = await Promise.all([
      prisma.orderFulfillment.groupBy({
        by: ["assignedStaffId", "status"],
        where: {
          assignedStaffId: {
            in: staffIds,
          },
        },
        _count: {
          _all: true,
        },
      }),

      prisma.orderFulfillment.count({
        where: {
          assignedStaffId: null,
          status: {
            in: ACTIVE_TASK_STATUSES,
          },
        },
      }),
    ]);

    const workloadMap = new Map();

    for (const member of staffMembers) {
      workloadMap.set(member.id, {
        totalAssigned: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        completedTasks: 0,
        failedTasks: 0,
        cancelledTasks: 0,
        activeTasks: 0,
      });
    }

    for (const group of taskGroups) {
      const counts = workloadMap.get(group.assignedStaffId);

      if (!counts) continue;

      const count = group._count._all;

      counts.totalAssigned += count;

      switch (group.status) {
        case "SCHEDULED":
        case "ASSIGNED":
          counts.pendingTasks += count;
          break;

        case "IN_TRANSIT":
          counts.inProgressTasks += count;
          break;

        case "COMPLETED":
          counts.completedTasks += count;
          break;

        case "FAILED":
          counts.failedTasks += count;
          break;

        case "CANCELLED":
          counts.cancelledTasks += count;
          break;

        default:
          break;
      }
    }

    let totalActiveTasks = 0;
    let lightWorkload = 0;
    let moderateWorkload = 0;
    let heavyWorkload = 0;

    const staff = staffMembers.map((member) => {
      const counts = workloadMap.get(member.id);

      counts.activeTasks = counts.pendingTasks + counts.inProgressTasks;

      const workloadLevel = getWorkloadLevel(counts.activeTasks);

      totalActiveTasks += counts.activeTasks;

      if (workloadLevel === "LIGHT") {
        lightWorkload += 1;
      } else if (workloadLevel === "MODERATE") {
        moderateWorkload += 1;
      } else {
        heavyWorkload += 1;
      }

      return {
        ...member,
        workload: {
          ...counts,
          workloadLevel,
        },
      };
    });

    return {
      staff,
      summary: {
        totalStaff: staff.length,
        totalActiveTasks,
        lightWorkload,
        moderateWorkload,
        heavyWorkload,
        unassignedTasks,
      },
    };
  },
};
