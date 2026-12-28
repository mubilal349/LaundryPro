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

const getFulfillmentLabel = (type) =>
  type === "PICKUP" ? "Pickup" : "Delivery";

const notifyUser = async (tx, userId, notification) => {
  return tx.notification.create({
    data: {
      userId,
      ...notification,
    },
  });
};

const syncOrderStatus = async (
  tx,
  orderId,
  type,
  fulfillmentStatus,
  changedById = null,
  notes = null,
) => {
  if (["CANCELLED", "FAILED"].includes(fulfillmentStatus)) {
    return;
  }

  let newOrderStatus = null;
  let note = notes?.trim() || null;

  if (type === "PICKUP" && fulfillmentStatus === "COMPLETED") {
    newOrderStatus = "PICKED_UP";
    note = note || "Customer order picked up successfully.";
  }

  if (type === "DELIVERY" && fulfillmentStatus === "IN_TRANSIT") {
    newOrderStatus = "OUT_FOR_DELIVERY";
    note = note || "Order is out for delivery.";
  }

  if (type === "DELIVERY" && fulfillmentStatus === "COMPLETED") {
    newOrderStatus = "DELIVERED";
    note = note || "Order delivered successfully.";
  }

  if (!newOrderStatus) return;

  const order = await tx.laundryOrder.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      customerId: true,
      orderNumber: true,
    },
  });

  if (!order || order.status === newOrderStatus) return;

  await tx.laundryOrder.update({
    where: { id: orderId },
    data: {
      status: newOrderStatus,
      ...(newOrderStatus === "DELIVERED" ? { deliveredAt: new Date() } : {}),
      statusHistory: {
        create: {
          previousStatus: order.status,
          newStatus: newOrderStatus,
          changedById,
          note,
        },
      },
    },
  });

  await notifyUser(tx, order.customerId, {
    title: "Order Status Updated",
    message: `Your order ${order.orderNumber} is now ${newOrderStatus
      .replaceAll("_", " ")
      .toLowerCase()}.`,
    type: "ORDER",
    link: `/orders/${order.id}`,
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      previousStatus: order.status,
      newStatus: newOrderStatus,
    },
  });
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

      const label = getFulfillmentLabel(data.type);

      await notifyUser(tx, order.customerId, {
        title: `${label} Scheduled`,
        message: `Your ${label.toLowerCase()} for order ${order.orderNumber} has been scheduled.`,
        type: "FULFILLMENT",
        link: `/orders/${order.id}`,
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          fulfillmentId: fulfillment.id,
          type: data.type,
          scheduledAt: fulfillment.scheduledAt,
        },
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
        include: fulfillmentInclude,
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

      const updated = await tx.orderFulfillment.update({
        where: {
          id: fulfillmentId,
        },
        data: {
          assignedStaffId: staffId,
          status: "ASSIGNED",
        },
        include: fulfillmentInclude,
      });

      const label = getFulfillmentLabel(fulfillment.type);

      await notifyUser(tx, staffId, {
        title: "New Task Assigned",
        message: `You have been assigned a ${label.toLowerCase()} task for order ${fulfillment.order.orderNumber}.`,
        type: "FULFILLMENT",
        link: `/staff/tasks/${fulfillment.id}`,
        metadata: {
          fulfillmentId: fulfillment.id,
          orderId: fulfillment.orderId,
          orderNumber: fulfillment.order.orderNumber,
          type: fulfillment.type,
        },
      });

      await notifyUser(tx, fulfillment.order.customerId, {
        title: `${label} Staff Assigned`,
        message: `A staff member has been assigned to your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber}.`,
        type: "FULFILLMENT",
        link: `/orders/${fulfillment.orderId}`,
        metadata: {
          fulfillmentId: fulfillment.id,
          orderId: fulfillment.orderId,
          orderNumber: fulfillment.order.orderNumber,
          type: fulfillment.type,
          assignedStaffId: staffId,
        },
      });

      return updated;
    });
  },

  updateSchedule: async (fulfillmentId, data) => {
    return prisma.$transaction(async (tx) => {
      const fulfillment = await tx.orderFulfillment.findUnique({
        where: {
          id: fulfillmentId,
        },
        include: fulfillmentInclude,
      });

      if (!fulfillment) {
        throw new Error("Fulfillment not found.");
      }

      if (["COMPLETED", "CANCELLED"].includes(fulfillment.status)) {
        throw new Error(
          "Completed or cancelled fulfillment cannot be rescheduled.",
        );
      }

      const updated = await tx.orderFulfillment.update({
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

      const label = getFulfillmentLabel(fulfillment.type);

      await notifyUser(tx, fulfillment.order.customerId, {
        title: `${label} Rescheduled`,
        message: `Your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber} has been rescheduled.`,
        type: "FULFILLMENT",
        link: `/orders/${fulfillment.orderId}`,
        metadata: {
          fulfillmentId,
          orderId: fulfillment.orderId,
          orderNumber: fulfillment.order.orderNumber,
          type: fulfillment.type,
          scheduledAt: updated.scheduledAt,
        },
      });

      if (fulfillment.assignedStaffId) {
        await notifyUser(tx, fulfillment.assignedStaffId, {
          title: "Task Schedule Updated",
          message: `The ${label.toLowerCase()} schedule for order ${fulfillment.order.orderNumber} has changed.`,
          type: "FULFILLMENT",
          link: `/staff/tasks/${fulfillmentId}`,
          metadata: {
            fulfillmentId,
            orderId: fulfillment.orderId,
            orderNumber: fulfillment.order.orderNumber,
            scheduledAt: updated.scheduledAt,
          },
        });
      }

      return updated;
    });
  },

  updateFulfillmentStatus: async (fulfillmentId, user, newStatus, notes) => {
    return prisma.$transaction(async (tx) => {
      const fulfillment = await tx.orderFulfillment.findUnique({
        where: {
          id: fulfillmentId,
        },
        include: fulfillmentInclude,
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
        user.id,
        notes,
      );

      const label = getFulfillmentLabel(fulfillment.type);

      const statusMessage = {
        ASSIGNED: `${label} task for order ${fulfillment.order.orderNumber} has been assigned.`,
        IN_TRANSIT: `Your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber} is now in progress.`,
        COMPLETED: `Your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber} has been completed.`,
        FAILED: `Your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber} could not be completed.`,
        CANCELLED: `Your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber} has been cancelled.`,
      };

      await notifyUser(tx, fulfillment.order.customerId, {
        title: `${label} Status Updated`,
        message:
          statusMessage[newStatus] ||
          `${label} status changed to ${newStatus.toLowerCase()}.`,
        type: "FULFILLMENT",
        link: `/orders/${fulfillment.orderId}`,
        metadata: {
          fulfillmentId,
          orderId: fulfillment.orderId,
          orderNumber: fulfillment.order.orderNumber,
          type: fulfillment.type,
          previousStatus: fulfillment.status,
          newStatus,
        },
      });

      return updated;
    });
  },
};
