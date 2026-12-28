import { prisma } from "../config/prisma.js";

const orderInclude = {
  items: {
    include: {
      service: {
        include: {
          category: true,
        },
      },
    },
  },
  fulfillments: {
    include: {
      address: true,
    },
  },
  statusHistory: {
    orderBy: {
      createdAt: "desc",
    },
  },
};

const generateOrderNumber = () => {
  const timestamp = Date.now().toString();
  const random = Math.floor(1000 + Math.random() * 9000);

  return `LP-${timestamp}-${random}`;
};

const toNumber = (value) => Number(value);

const notifyAdmins = async (tx, notification) => {
  const admins = await tx.user.findMany({
    where: {
      role: "ADMIN",
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  if (admins.length === 0) return;

  await tx.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      ...notification,
    })),
  });
};

const allowedOrderTransitions = {
  DRAFT: ["PENDING", "CANCELLED"],
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PICKUP_SCHEDULED", "PICKED_UP", "CANCELLED"],
  PICKUP_SCHEDULED: ["PICKED_UP", "CANCELLED"],
  PICKED_UP: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["READY_FOR_DELIVERY", "CANCELLED"],
  READY_FOR_DELIVERY: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

const buildAdminOrderWhere = ({
  search,
  status,
  paymentStatus,
  dateFrom,
  dateTo,
}) => {
  const where = {};

  if (status) {
    where.status = status;
  }

  if (paymentStatus) {
    where.paymentStatus = paymentStatus;
  }

  if (search?.trim()) {
    const term = search.trim();

    where.OR = [
      {
        orderNumber: {
          contains: term,
          mode: "insensitive",
        },
      },
      {
        customer: {
          firstName: {
            contains: term,
            mode: "insensitive",
          },
        },
      },
      {
        customer: {
          lastName: {
            contains: term,
            mode: "insensitive",
          },
        },
      },
      {
        customer: {
          email: {
            contains: term,
            mode: "insensitive",
          },
        },
      },
    ];
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};

    if (dateFrom) {
      where.createdAt.gte = new Date(`${dateFrom}T00:00:00.000`);
    }

    if (dateTo) {
      where.createdAt.lte = new Date(`${dateTo}T23:59:59.999`);
    }
  }

  return where;
};

export const orderService = {
  createOrder: async (customerId, data) => {
    const { addressId, items, scheduledPickupAt, customerNotes } = data;

    return prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: {
          id: addressId,
          userId: customerId,
        },
      });

      if (!address) {
        throw new Error("The selected address was not found.");
      }

      const serviceIds = items.map((item) => item.serviceId);

      const services = await tx.service.findMany({
        where: {
          id: {
            in: serviceIds,
          },
          isActive: true,
          category: {
            isActive: true,
          },
        },
      });

      if (services.length !== serviceIds.length) {
        throw new Error("One or more selected services are unavailable.");
      }

      const serviceMap = new Map(
        services.map((service) => [service.id, service]),
      );

      const orderItems = items.map((item) => {
        const service = serviceMap.get(item.serviceId);
        const quantity = toNumber(item.quantity);
        const unitPrice = toNumber(service.pricePerUnit);
        const totalPrice = quantity * unitPrice;

        return {
          serviceId: service.id,
          quantity,
          unitPrice,
          totalPrice,
          notes: item.notes?.trim() || null,
        };
      });

      const subtotal = orderItems.reduce(
        (sum, item) => sum + item.totalPrice,
        0,
      );

      const tax = 0;
      const discount = 0;
      const total = subtotal + tax - discount;

      const order = await tx.laundryOrder.create({
        data: {
          orderNumber: generateOrderNumber(),
          customerId,
          status: "PENDING",
          paymentStatus: "PENDING",
          subtotal,
          tax,
          discount,
          total,
          customerNotes: customerNotes?.trim() || null,
          scheduledPickupAt: scheduledPickupAt
            ? new Date(scheduledPickupAt)
            : null,
          items: {
            create: orderItems,
          },
          fulfillments: {
            create: {
              addressId,
              type: "PICKUP",
              status: "SCHEDULED",
              scheduledAt: scheduledPickupAt
                ? new Date(scheduledPickupAt)
                : new Date(),
            },
          },
          statusHistory: {
            create: {
              newStatus: "PENDING",
              note: "Order created by customer.",
            },
          },
        },
        include: orderInclude,
      });

      await notifyAdmins(tx, {
        title: "New Order Received",
        message: `A new order ${order.orderNumber} has been placed.`,
        type: "ORDER",
        link: `/admin/orders/${order.id}`,
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
        },
      });

      return order;
    });
  },

  getCustomerOrders: async (customerId) => {
    return prisma.laundryOrder.findMany({
      where: {
        customerId,
      },
      include: orderInclude,
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  getCustomerOrderById: async (customerId, orderId) => {
    return prisma.laundryOrder.findFirst({
      where: {
        id: orderId,
        customerId,
      },
      include: orderInclude,
    });
  },

  cancelCustomerOrder: async (customerId, orderId) => {
    return prisma.$transaction(async (tx) => {
      const order = await tx.laundryOrder.findFirst({
        where: {
          id: orderId,
          customerId,
        },
      });

      if (!order) {
        throw new Error("Order not found.");
      }

      if (!["DRAFT", "PENDING"].includes(order.status)) {
        throw new Error("Only draft or pending orders can be cancelled.");
      }

      const updatedOrder = await tx.laundryOrder.update({
        where: {
          id: orderId,
        },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
          statusHistory: {
            create: {
              previousStatus: order.status,
              newStatus: "CANCELLED",
              note: "Order cancelled by customer.",
            },
          },
          fulfillments: {
            updateMany: {
              where: {
                status: {
                  in: ["SCHEDULED", "ASSIGNED"],
                },
              },
              data: {
                status: "CANCELLED",
              },
            },
          },
        },
        include: orderInclude,
      });

      await notifyAdmins(tx, {
        title: "Order Cancelled",
        message: `Customer cancelled order ${order.orderNumber}.`,
        type: "ORDER",
        link: `/admin/orders/${order.id}`,
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: "CANCELLED",
        },
      });

      return updatedOrder;
    });
  },

  getAllOrders: async ({
    search,
    status,
    paymentStatus,
    dateFrom,
    dateTo,
    page = 1,
    limit = 10,
  }) => {
    const where = buildAdminOrderWhere({
      search,
      status,
      paymentStatus,
      dateFrom,
      dateTo,
    });

    const [orders, total] = await prisma.$transaction([
      prisma.laundryOrder.findMany({
        where,
        include: {
          ...orderInclude,
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.laundryOrder.count({ where }),
    ]);

    return {
      orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  updateOrderStatus: async (orderId, adminId, newStatus, note) => {
    return prisma.$transaction(async (tx) => {
      const order = await tx.laundryOrder.findUnique({
        where: {
          id: orderId,
        },
      });

      if (!order) {
        throw new Error("Order not found.");
      }

      if (order.status === newStatus) {
        throw new Error(`Order is already in ${newStatus} status.`);
      }

      const allowedNextStatuses = allowedOrderTransitions[order.status] || [];

      if (!allowedNextStatuses.includes(newStatus)) {
        throw new Error(
          `Invalid order status transition from ${order.status} to ${newStatus}.`,
        );
      }

      const updatedOrder = await tx.laundryOrder.update({
        where: {
          id: orderId,
        },
        data: {
          status: newStatus,
          ...(newStatus === "DELIVERED" ? { deliveredAt: new Date() } : {}),
          ...(newStatus === "CANCELLED" ? { cancelledAt: new Date() } : {}),
          ...(newStatus === "CANCELLED"
            ? {
                fulfillments: {
                  updateMany: {
                    where: {
                      status: {
                        in: ["SCHEDULED", "ASSIGNED"],
                      },
                    },
                    data: {
                      status: "CANCELLED",
                    },
                  },
                },
              }
            : {}),
          statusHistory: {
            create: {
              previousStatus: order.status,
              newStatus,
              changedById: adminId,
              note: note?.trim() || null,
            },
          },
        },
        include: orderInclude,
      });

      await tx.notification.create({
        data: {
          userId: order.customerId,
          title: "Order Status Updated",
          message: `Your order ${order.orderNumber} status is now ${newStatus.replaceAll("_", " ").toLowerCase()}.`,
          type: "ORDER",
          link: `/orders/${order.id}`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            previousStatus: order.status,
            newStatus,
          },
        },
      });

      return updatedOrder;
    });
  },
};
