import { prisma } from "../config/prisma.js";

const createPaymentError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const paymentInclude = {
  order: {
    select: {
      id: true,
      orderNumber: true,
      customerId: true,
      total: true,
      paymentStatus: true,
      status: true,
    },
  },
};

const successfulStatuses = ["PAID", "PARTIALLY_PAID"];

const reservedStatuses = ["PENDING", ...successfulStatuses];

const allowedPaymentTransitions = {
  PENDING: ["PAID", "PARTIALLY_PAID", "FAILED"],
  PARTIALLY_PAID: ["PAID", "FAILED", "REFUNDED"],
  PAID: ["REFUNDED"],
  FAILED: [],
  REFUNDED: [],
};

const runSerializableTransaction = async (callback) => {
  const maxRetries = 3;

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    try {
      return await prisma.$transaction(callback, {
        isolationLevel: "Serializable",
      });
    } catch (error) {
      if (error.code === "P2034" && attempt < maxRetries - 1) {
        continue;
      }

      throw error;
    }
  }
};

const notifyAdmins = async (tx, notification) => {
  const admins = await tx.user.findMany({
    where: {
      role: "ADMIN",
      isActive: true,
    },
    select: { id: true },
  });

  if (!admins.length) return;

  await tx.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      ...notification,
    })),
  });
};

const syncOrderPaymentStatus = async (tx, orderId) => {
  const payments = await tx.payment.findMany({
    where: { orderId },
  });

  const successfulAmount = payments
    .filter((payment) => successfulStatuses.includes(payment.status))
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const order = await tx.laundryOrder.findUnique({
    where: { id: orderId },
    select: { total: true },
  });

  if (!order) {
    throw createPaymentError("Order not found.", 404);
  }

  let paymentStatus = "PENDING";

  if (successfulAmount >= Number(order.total)) {
    paymentStatus = "PAID";
  } else if (successfulAmount > 0) {
    paymentStatus = "PARTIALLY_PAID";
  } else if (
    payments.length > 0 &&
    payments.every((payment) => ["FAILED", "REFUNDED"].includes(payment.status))
  ) {
    paymentStatus = payments.some((payment) => payment.status === "REFUNDED")
      ? "REFUNDED"
      : "FAILED";
  }

  await tx.laundryOrder.update({
    where: { id: orderId },
    data: { paymentStatus },
  });

  return paymentStatus;
};

const getReservedAmount = (payments) =>
  payments
    .filter((payment) => reservedStatuses.includes(payment.status))
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

export const paymentService = {
  createCustomerPayment: async (customerId, data) => {
    const { orderId, amount, method, reference, notes } = data;

    return runSerializableTransaction(async (tx) => {
      const order = await tx.laundryOrder.findFirst({
        where: {
          id: orderId,
          customerId,
        },
      });

      if (!order) {
        throw createPaymentError("Order not found.", 404);
      }

      if (order.status === "CANCELLED") {
        throw createPaymentError(
          "Payments cannot be added to cancelled orders.",
          400,
        );
      }

      const existingPayments = await tx.payment.findMany({
        where: { orderId },
      });

      const reservedAmount = getReservedAmount(existingPayments);
      const remainingAmount = Number(order.total) - reservedAmount;

      if (amount > remainingAmount) {
        throw createPaymentError(
          `Payment exceeds the remaining balance of ${Math.max(0, remainingAmount).toFixed(2)}.`,
          400,
        );
      }

      if (remainingAmount <= 0) {
        throw createPaymentError(
          "The order has no remaining payment balance.",
          400,
        );
      }

      const payment = await tx.payment.create({
        data: {
          orderId,
          amount,
          method,
          status: "PENDING",
          reference: reference?.trim() || null,
          notes: notes?.trim() || null,
        },
        include: paymentInclude,
      });

      await notifyAdmins(tx, {
        title: "New Payment Received",
        message: `A payment of ${Number(amount).toFixed(2)} was submitted for order ${order.orderNumber}.`,
        type: "PAYMENT",
        link: `/admin/payments`,
        metadata: {
          paymentId: payment.id,
          orderId: order.id,
          orderNumber: order.orderNumber,
          amount: Number(amount),
          status: "PENDING",
        },
      });

      return payment;
    });
  },

  getCustomerPayments: async (customerId) => {
    return prisma.payment.findMany({
      where: {
        order: {
          customerId,
        },
      },
      include: paymentInclude,
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  getCustomerPaymentById: async (customerId, paymentId) => {
    return prisma.payment.findFirst({
      where: {
        id: paymentId,
        order: {
          customerId,
        },
      },
      include: paymentInclude,
    });
  },

  getAllPayments: async ({ status, method, page = 1, limit = 10 }) => {
    const where = {
      ...(status ? { status } : {}),
      ...(method ? { method } : {}),
    };

    const [payments, total] = await prisma.$transaction([
      prisma.payment.findMany({
        where,
        include: {
          ...paymentInclude,
          order: {
            include: {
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
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.payment.count({ where }),
    ]);

    return {
      payments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  updatePaymentStatus: async (paymentId, newStatus, data = {}) => {
    return runSerializableTransaction(async (tx) => {
      const existingPayment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: paymentInclude,
      });

      if (!existingPayment) {
        throw createPaymentError("Payment not found.", 404);
      }

      if (existingPayment.status === newStatus) {
        throw createPaymentError(
          `Payment is already in ${newStatus} status.`,
          409,
        );
      }

      const allowedTransitions =
        allowedPaymentTransitions[existingPayment.status] || [];

      if (!allowedTransitions.includes(newStatus)) {
        throw createPaymentError(
          `Invalid payment status transition from ${existingPayment.status} to ${newStatus}.`,
          400,
        );
      }

      if (successfulStatuses.includes(newStatus)) {
        const otherPayments = await tx.payment.findMany({
          where: {
            orderId: existingPayment.orderId,
            id: { not: paymentId },
          },
        });

        const reservedAmount = getReservedAmount(otherPayments);
        const orderTotal = Number(existingPayment.order.total);
        const remainingAmount = orderTotal - reservedAmount;

        if (Number(existingPayment.amount) > remainingAmount) {
          throw createPaymentError(
            `Payment approval exceeds the remaining order balance of ${Math.max(0, remainingAmount).toFixed(2)}.`,
            409,
          );
        }
      }

      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: newStatus,
          paidAt: successfulStatuses.includes(newStatus) ? new Date() : null,
          ...(data.transactionId !== undefined
            ? { transactionId: data.transactionId?.trim() || null }
            : {}),
          ...(data.reference !== undefined
            ? { reference: data.reference?.trim() || null }
            : {}),
          ...(data.notes !== undefined
            ? { notes: data.notes?.trim() || null }
            : {}),
        },
        include: paymentInclude,
      });

      const orderPaymentStatus = await syncOrderPaymentStatus(
        tx,
        existingPayment.orderId,
      );

      await tx.notification.create({
        data: {
          userId: existingPayment.order.customerId,
          title: "Payment Status Updated",
          message: `Your payment of ${Number(existingPayment.amount).toFixed(2)} for order ${existingPayment.order.orderNumber} is now ${newStatus.replaceAll("_", " ").toLowerCase()}.`,
          type: "PAYMENT",
          link: `/orders/${existingPayment.orderId}`,
          metadata: {
            paymentId,
            orderId: existingPayment.orderId,
            orderNumber: existingPayment.order.orderNumber,
            previousStatus: existingPayment.status,
            newStatus,
            orderPaymentStatus,
          },
        },
      });

      return {
        payment: updatedPayment,
        orderPaymentStatus,
      };
    });
  },
};
