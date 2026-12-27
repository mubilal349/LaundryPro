import { prisma } from "../config/prisma.js";

const ACTIVE_ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "PROCESSING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
];

const COMPLETED_ORDER_STATUS = "DELIVERED";
const CANCELLED_ORDER_STATUS = "CANCELLED";

const toNumber = (value) => Number(value ?? 0);

const getDateRange = (period) => {
  const endDate = new Date();
  const startDate = new Date(endDate);

  if (period === "week") {
    startDate.setDate(startDate.getDate() - 6);
  } else if (period === "year") {
    startDate.setMonth(startDate.getMonth() - 11);
    startDate.setDate(1);
  } else {
    startDate.setDate(startDate.getDate() - 29);
  }

  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  return { startDate, endDate };
};

const getPaymentDate = (payment) => payment.paidAt ?? payment.createdAt;

const getRevenueBucket = (date, period) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  if (period === "year") {
    return `${year}-${month}`;
  }

  return `${year}-${month}-${day}`;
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
            in: ACTIVE_ORDER_STATUSES,
          },
        },
      }),

      prisma.laundryOrder.count({
        where: {
          status: COMPLETED_ORDER_STATUS,
        },
      }),

      prisma.laundryOrder.count({
        where: {
          status: CANCELLED_ORDER_STATUS,
        },
      }),

      prisma.payment.aggregate({
        where: {
          status: "PAID",
        },
        _sum: {
          amount: true,
        },
      }),

      prisma.laundryOrder.findMany({
        take: 8,
        orderBy: {
          createdAt: "desc",
        },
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
        totalRevenue: toNumber(revenue._sum.amount),
      },
      recentOrders,
    };
  },

  getOrderStatistics: async () => {
    const [
      totalOrders,
      statusCounts,
      paymentCounts,
      revenue,
    ] = await Promise.all([
      prisma.laundryOrder.count(),

      prisma.laundryOrder.groupBy({
        by: ["status"],
        _count: {
          _all: true,
        },
      }),

      prisma.laundryOrder.groupBy({
        by: ["paymentStatus"],
        _count: {
          _all: true,
        },
      }),

      prisma.payment.aggregate({
        where: {
          status: "PAID",
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    const ordersByStatus = Object.fromEntries(
      statusCounts.map((item) => [
        item.status,
        item._count._all,
      ]),
    );

    const ordersByPaymentStatus = Object.fromEntries(
      paymentCounts.map((item) => [
        item.paymentStatus,
        item._count._all,
      ]),
    );

    return {
      totalOrders,
      activeOrders: ACTIVE_ORDER_STATUSES.reduce(
        (total, status) => total + (ordersByStatus[status] ?? 0),
        0,
      ),
      completedOrders: ordersByStatus[COMPLETED_ORDER_STATUS] ?? 0,
      cancelledOrders: ordersByStatus[CANCELLED_ORDER_STATUS] ?? 0,
      totalRevenue: toNumber(revenue._sum.amount),
      ordersByStatus,
      ordersByPaymentStatus,
    };
  },

  getRevenueReport: async (period = "month") => {
    const { startDate, endDate } = getDateRange(period);

    const payments = await prisma.payment.findMany({
      where: {
        status: "PAID",
        OR: [
          {
            paidAt: {
              gte: startDate,
              lte: endDate,
            },
          },
          {
            paidAt: null,
            createdAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        ],
      },
      select: {
        amount: true,
        paidAt: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const buckets = new Map();

    for (const payment of payments) {
      const paymentDate = getPaymentDate(payment);
      const bucket = getRevenueBucket(paymentDate, period);

      if (!buckets.has(bucket)) {
        buckets.set(bucket, {
          date: bucket,
          revenue: 0,
          payments: 0,
        });
      }

      const entry = buckets.get(bucket);
      entry.revenue += toNumber(payment.amount);
      entry.payments += 1;
    }

    const data = Array.from(buckets.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    return {
      period,
      startDate,
      endDate,
      totalRevenue: data.reduce(
        (total, item) => total + item.revenue,
        0,
      ),
      totalPayments: payments.length,
      data,
    };
  },

  getPopularServices: async () => {
    const popularItems = await prisma.orderItem.groupBy({
      by: ["serviceId"],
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

    if (popularItems.length === 0) {
      return [];
    }

    const services = await prisma.service.findMany({
      where: {
        id: {
          in: popularItems.map((item) => item.serviceId),
        },
      },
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

    const serviceMap = new Map(
      services.map((service) => [service.id, service]),
    );

    return popularItems.map((item) => {
      const service = serviceMap.get(item.serviceId);

      return {
        serviceId: item.serviceId,
        serviceName: service?.name ?? "Unknown service",
        categoryName: service?.category?.name ?? null,
        totalQuantity: toNumber(item._sum.quantity),
        totalRevenue: toNumber(item._sum.totalPrice),
        orderItemCount: item._count._all,
      };
    });
  },

  getStaffPerformance: async () => {
    const staff = await prisma.user.findMany({
      where: {
        role: "STAFF",
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        assignedOrders: {
          select: {
            id: true,
            status: true,
            total: true,
          },
        },
      },
    });

    return staff
      .map((member) => {
        const assignedOrders = member.assignedOrders;

        const completedOrders = assignedOrders.filter(
          (order) => order.status === COMPLETED_ORDER_STATUS,
        );

        const activeOrders = assignedOrders.filter((order) =>
          ACTIVE_ORDER_STATUSES.includes(order.status),
        );

        return {
          id: member.id,
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
          totalOrders: assignedOrders.length,
          activeOrders: activeOrders.length,
          completedOrders: completedOrders.length,
          completedOrderValue: completedOrders.reduce(
            (total, order) => total + toNumber(order.total),
            0,
          ),
        };
      })
      .sort((a, b) => b.completedOrders - a.completedOrders);
  },
};
