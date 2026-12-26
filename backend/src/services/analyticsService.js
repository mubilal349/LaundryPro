import { prisma } from "../config/prisma.js";

const getDateRange = (period = "month") => {
  const now = new Date();
  const start = new Date(now);

  if (period === "week") {
    start.setDate(now.getDate() - 6);
  } else if (period === "month") {
    start.setDate(now.getDate() - 29);
  } else if (period === "year") {
    start.setMonth(now.getMonth() - 11, 1);
  } else {
    throw new Error("Invalid reporting period.");
  }

  start.setHours(0, 0, 0, 0);

  return { start, end: now };
};

const getRevenueSummary = async (start, end) => {
  const payments = await prisma.payment.findMany({
    where: {
      status: "PAID",
      paidAt: {
        gte: start,
        lte: end,
      },
    },
    select: {
      amount: true,
    },
  });

  return payments.reduce((total, payment) => total + Number(payment.amount), 0);
};

export const analyticsService = {
  getDashboardOverview: async () => {
    const [
      totalCustomers,
      totalStaff,
      totalOrders,
      activeOrders,
      completedOrders,
      cancelledOrders,
      revenue,
      recentOrders,
    ] = await Promise.all([
      prisma.user.count({
        where: { role: "CUSTOMER" },
      }),

      prisma.user.count({
        where: {
          role: "STAFF",
          isActive: true,
        },
      }),

      prisma.laundryOrder.count(),

      prisma.laundryOrder.count({
        where: {
          status: {
            notIn: ["DELIVERED", "CANCELLED"],
          },
        },
      }),

      prisma.laundryOrder.count({
        where: { status: "DELIVERED" },
      }),

      prisma.laundryOrder.count({
        where: { status: "CANCELLED" },
      }),

      prisma.payment.aggregate({
        where: { status: "PAID" },
        _sum: { amount: true },
      }),

      prisma.laundryOrder.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          items: {
            include: {
              service: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      statistics: {
        totalCustomers,
        totalStaff,
        totalOrders,
        activeOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue: Number(revenue._sum.amount || 0),
      },
      recentOrders,
    };
  },

  getOrderStatistics: async () => {
    const groupedOrders = await prisma.laundryOrder.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
      orderBy: {
        status: "asc",
      },
    });

    const statusCounts = Object.fromEntries(
      groupedOrders.map((item) => [item.status, item._count._all]),
    );

    return {
      totalOrders: groupedOrders.reduce(
        (total, item) => total + item._count._all,
        0,
      ),
      statusCounts,
    };
  },

  getRevenueReport: async (period = "month") => {
    const { start, end } = getDateRange(period);

    const payments = await prisma.payment.findMany({
      where: {
        status: "PAID",
        paidAt: {
          gte: start,
          lte: end,
        },
      },
      select: {
        amount: true,
        paidAt: true,
      },
      orderBy: {
        paidAt: "asc",
      },
    });

    const revenueByDate = new Map();

    for (const payment of payments) {
      if (!payment.paidAt) continue;

      let key;

      if (period === "year") {
        key = `${payment.paidAt.getFullYear()}-${String(
          payment.paidAt.getMonth() + 1,
        ).padStart(2, "0")}`;
      } else {
        key = payment.paidAt.toISOString().slice(0, 10);
      }

      const current = revenueByDate.get(key) || 0;

      revenueByDate.set(key, current + Number(payment.amount));
    }

    const entries = Array.from(revenueByDate, ([date, amount]) => ({
      date,
      revenue: Number(amount.toFixed(2)),
    }));

    return {
      period,
      startDate: start,
      endDate: end,
      totalRevenue: Number(
        payments
          .reduce((total, payment) => total + Number(payment.amount), 0)
          .toFixed(2),
      ),
      transactionCount: payments.length,
      report: entries,
    };
  },

  getPopularServices: async () => {
    const popularServices = await prisma.orderItem.groupBy({
      by: ["serviceId"],
      where: {
        order: {
          is: {
            status: {
              not: "CANCELLED",
            },
          },
        },
      },
      _sum: {
        quantity: true,
        totalPrice: true,
      },
      _count: {
        _all: true,
      },
      orderBy: {
        _sum: {
          quantity: "desc",
        },
      },
      take: 10,
    });

    const services = await Promise.all(
      popularServices.map(async (item) => {
        const service = await prisma.service.findUnique({
          where: { id: item.serviceId },
          select: {
            id: true,
            name: true,
            category: {
              select: {
                name: true,
              },
            },
          },
        });

        return {
          service,
          totalQuantity: Number(item._sum.quantity || 0),
          totalSales: Number(item._sum.totalPrice || 0),
          orderItemCount: item._count._all,
        };
      }),
    );

    return services.filter((item) => item.service);
  },

  getStaffPerformance: async () => {
    const staffMembers = await prisma.user.findMany({
      where: {
        role: "STAFF",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        isActive: true,
        assignedOrders: {
          select: {
            id: true,
            status: true,
          },
        },
        fulfillments: {
          where: {
            status: "COMPLETED",
          },
          select: {
            id: true,
            type: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return staffMembers.map((staff) => ({
      id: staff.id,
      firstName: staff.firstName,
      lastName: staff.lastName,
      email: staff.email,
      isActive: staff.isActive,
      assignedOrders: staff.assignedOrders.length,
      completedOrders: staff.assignedOrders.filter(
        (order) => order.status === "DELIVERED",
      ).length,
      completedFulfillments: staff.fulfillments.length,
      completedPickups: staff.fulfillments.filter(
        (item) => item.type === "PICKUP",
      ).length,
      completedDeliveries: staff.fulfillments.filter(
        (item) => item.type === "DELIVERY",
      ).length,
    }));
  },
};
