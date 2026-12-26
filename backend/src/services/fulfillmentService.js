import { prisma } from "../config/prisma.js";

const fulfillmentInclude = {
  order: {
    select: {
      id: true,
      orderNumber: true,
      customerId: true,
      status: true,
      paymentStatus: true,
      total: true,
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  },
  address: true,
  assignedStaff: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    },
  },
};

const syncOrderStatus = async (tx, orderId, type, status) => {
  if (status === "CANCELLED" || status === "FAILED") {
    return;
  }

  if (type === "PICKUP" && status === "COMPLETED") {
    await tx.laundryOrder.update({
      where: { id: orderId },
      data: {
        status: "PICKED_UP",
      },
    });
  }

  if (type === "DELIVERY" && status === "COMPLETED") {
    await tx.laundryOrder.update({
      where: { id: orderId },
      data: {
        status: "DELIVERED",
        deliveredAt: new Date(),
      },
    });
  }

  if (status === "IN_TRANSIT" && type === "DELIVERY") {
    await tx.laundryOrder.update({
      where: { id: orderId },
      data: {
        status: "OUT_FOR_DELIVERY",
      },
    });
  }
};

export const fulfillmentService = {
  getCustomerFulfillments: async (customerId) => {
    return prisma.orderFulfillment.findMany({
      where: {
        order: {
          customerId,
        },
      },
      include: fulfillmentInclude,
      orderBy: {
        scheduledAt: "desc",
      },
    });
  },

  getCustomerFulfillmentById: async (customerId, fulfillmentId) => {
    return prisma.orderFulfillment.findFirst({
      where: {
        id: fulfillmentId,
        order: {
          customerId,
        },
      },
      include: fulfillmentInclude,
    });
  },

  getAllFulfillments: async ({ status, type, page = 1, limit = 10 }) => {
    const where = {
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
    };

    const [fulfillments, total] = await prisma.$transaction([
      prisma.orderFulfillment.findMany({
        where,
        include: fulfillmentInclude,
        orderBy: {
          scheduledAt: "asc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.orderFulfillment.count({ where }),
    ]);

    return {
      fulfillments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  getStaffFulfillments: async (staffId) => {
    return prisma.orderFulfillment.findMany({
      where: {
        assignedStaffId: staffId,
      },
      include: fulfillmentInclude,
      orderBy: {
        scheduledAt: "asc",
      },
    });
  },

  createFulfillment: async (data) => {
    return prisma.$transaction(async (tx) => {
      const order = await tx.laundryOrder.findUnique({
        where: {
          id: data.orderId,
        },
      });

      if (!order) {
        throw new Error("Order not found.");
      }

      if (order.status === "CANCELLED") {
        throw new Error("Cannot schedule fulfillment for a cancelled order.");
      }

      if (data.addressId) {
        const address = await tx.address.findFirst({
          where: {
            id: data.addressId,
            userId: order.customerId,
          },
        });

        if (!address) {
          throw new Error(
            "The selected address does not belong to this customer.",
          );
        }
      }

      const fulfillment = await tx.orderFulfillment.create({
        data: {
          orderId: data.orderId,
          addressId: data.addressId || null,
          type: data.type,
          status: "SCHEDULED",
          scheduledAt: new Date(data.scheduledAt),
          notes: data.notes?.trim() || null,
        },
        include: fulfillmentInclude,
      });

      return fulfillment;
    });
  },

  assignStaff: async (fulfillmentId, staffId) => {
    return prisma.$transaction(async (tx) => {
      const fulfillment = await tx.orderFulfillment.findUnique({
        where: {
          id: fulfillmentId,
        },
      });

      if (!fulfillment) {
        throw new Error("Fulfillment not found.");
      }

      const staff = await tx.user.findFirst({
        where: {
          id: staffId,
          role: "STAFF",
          isActive: true,
        },
      });

      if (!staff) {
        throw new Error("Active staff member not found.");
      }

      if (["COMPLETED", "CANCELLED"].includes(fulfillment.status)) {
        throw new Error("This fulfillment cannot be assigned.");
      }

      return tx.orderFulfillment.update({
        where: {
          id: fulfillmentId,
        },
        data: {
          assignedStaffId: staffId,
          status: "ASSIGNED",
        },
        include: fulfillmentInclude,
      });
    });
  },

  updateSchedule: async (fulfillmentId, data) => {
    const fulfillment = await prisma.orderFulfillment.findUnique({
      where: {
        id: fulfillmentId,
      },
    });

    if (!fulfillment) {
      throw new Error("Fulfillment not found.");
    }

    if (["COMPLETED", "CANCELLED"].includes(fulfillment.status)) {
      throw new Error(
        "Completed or cancelled fulfillment cannot be rescheduled.",
      );
    }

    return prisma.orderFulfillment.update({
      where: {
        id: fulfillmentId,
      },
      data: {
        scheduledAt: new Date(data.scheduledAt),
        ...(data.notes !== undefined
          ? { notes: data.notes?.trim() || null }
          : {}),
      },
      include: fulfillmentInclude,
    });
  },

  updateFulfillmentStatus: async (fulfillmentId, user, newStatus, notes) => {
    return prisma.$transaction(async (tx) => {
      const fulfillment = await tx.orderFulfillment.findUnique({
        where: {
          id: fulfillmentId,
        },
      });

      if (!fulfillment) {
        throw new Error("Fulfillment not found.");
      }

      if (user.role === "STAFF" && fulfillment.assignedStaffId !== user.id) {
        throw new Error("You can only update your assigned tasks.");
      }

      if (["COMPLETED", "CANCELLED", "FAILED"].includes(fulfillment.status)) {
        throw new Error("This fulfillment is already finalized.");
      }

      const updated = await tx.orderFulfillment.update({
        where: {
          id: fulfillmentId,
        },
        data: {
          status: newStatus,
          ...(newStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
          ...(notes !== undefined ? { notes: notes?.trim() || null } : {}),
        },
        include: fulfillmentInclude,
      });

      await syncOrderStatus(
        tx,
        fulfillment.orderId,
        fulfillment.type,
        newStatus,
      );

      return updated;
    });
  },
};
