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
  assignmentHistory: {
    orderBy: {
      assignedAt: "desc",
    },
    include: {
      staff: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      assignedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  },
};

const allowedFulfillmentTransitions = {
  SCHEDULED: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["IN_TRANSIT", "FAILED", "CANCELLED"],
  IN_TRANSIT: ["COMPLETED", "FAILED", "CANCELLED"],
  COMPLETED: [],
  FAILED: [],
  CANCELLED: [],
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

  if (!order) {
    throw new Error("Order associated with this fulfillment was not found.");
  }

  // Idempotency: do not create duplicate history or notifications.
  if (order.status === newOrderStatus) return;

  const allowedOrderSources = {
    PICKED_UP: ["CONFIRMED", "PICKUP_SCHEDULED"],
    OUT_FOR_DELIVERY: ["READY_FOR_DELIVERY"],
    DELIVERED: ["OUT_FOR_DELIVERY"],
  };

  const allowedSources = allowedOrderSources[newOrderStatus] || [];

  if (!allowedSources.includes(order.status)) {
    throw new Error(
      `Cannot update order from ${order.status} to ${newOrderStatus} through fulfillment. Please verify the order status first.`,
    );
  }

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

      if (["CANCELLED", "DELIVERED"].includes(order.status)) {
        throw new Error(
          "Cannot schedule fulfillment for a cancelled or delivered order.",
        );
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

  assignStaff: async (fulfillmentId, staffId, assignedById, reason = null) => {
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

      if (!["SCHEDULED", "ASSIGNED"].includes(fulfillment.status)) {
        throw new Error(
          "Staff can only be assigned to scheduled or already assigned fulfillments.",
        );
      }

      if (fulfillment.assignedStaffId === staffId) {
        throw new Error(
          "This staff member is already assigned to the fulfillment.",
        );
      }

      const previousStaffId = fulfillment.assignedStaffId;
      const label = getFulfillmentLabel(fulfillment.type);
      const assignmentReason = reason?.trim() || null;

      // Close the previous active assignment, if one exists.
      if (previousStaffId) {
        await tx.fulfillmentAssignment.updateMany({
          where: {
            fulfillmentId,
            endedAt: null,
          },
          data: {
            endedAt: new Date(),
          },
        });
      }

      // Record the new assignment.
      await tx.fulfillmentAssignment.create({
        data: {
          fulfillmentId,
          staffId,
          assignedById: assignedById || null,
          reason: assignmentReason,
        },
      });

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

      // Notify the previously assigned staff member.
      if (previousStaffId) {
        await notifyUser(tx, previousStaffId, {
          title: "Task Reassigned",
          message: `Your ${label.toLowerCase()} task for order ${fulfillment.order.orderNumber} has been reassigned to another staff member.`,
          type: "FULFILLMENT",
          link: `/staff/tasks/${fulfillment.id}`,
          metadata: {
            fulfillmentId,
            orderId: fulfillment.orderId,
            orderNumber: fulfillment.order.orderNumber,
            type: fulfillment.type,
            newStaffId: staffId,
            reason: assignmentReason,
          },
        });
      }

      await notifyUser(tx, staffId, {
        title: previousStaffId ? "Task Reassigned to You" : "New Task Assigned",
        message: `You have been assigned a ${label.toLowerCase()} task for order ${fulfillment.order.orderNumber}.`,
        type: "FULFILLMENT",
        link: `/staff/tasks/${fulfillment.id}`,
        metadata: {
          fulfillmentId: fulfillment.id,
          orderId: fulfillment.orderId,
          orderNumber: fulfillment.order.orderNumber,
          type: fulfillment.type,
          reason: assignmentReason,
        },
      });

      await notifyUser(tx, fulfillment.order.customerId, {
        title: `${label} Staff Assigned`,
        message: previousStaffId
          ? `The staff member assigned to your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber} has been changed.`
          : `A staff member has been assigned to your ${label.toLowerCase()} for order ${fulfillment.order.orderNumber}.`,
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

      if (!["SCHEDULED", "ASSIGNED"].includes(fulfillment.status)) {
        throw new Error(
          "Only scheduled or assigned fulfillments can be rescheduled.",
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

      const allowedNextStatuses =
        allowedFulfillmentTransitions[fulfillment.status] || [];

      if (!allowedNextStatuses.includes(newStatus)) {
        throw new Error(
          `Invalid fulfillment status transition: ${fulfillment.status} to ${newStatus}.`,
        );
      }

      // Require successful OTP verification before completing
      // either pickup or delivery. This applies to STAFF and ADMIN.
      if (newStatus === "COMPLETED") {
        const verification = await tx.fulfillmentVerification.findUnique({
          where: {
            fulfillmentId,
          },
          select: {
            verifiedAt: true,
            verifiedById: true,
          },
        });

        if (
          !verification?.verifiedAt ||
          !verification?.verifiedById ||
          verification.verifiedById !== fulfillment.assignedStaffId
        ) {
          throw new Error(
            "OTP must be verified by the currently assigned staff member before completing this fulfillment.",
          );
        }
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
