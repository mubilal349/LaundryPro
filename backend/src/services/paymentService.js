import { prisma } from "../config/prisma.js";

const createPaymentError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Convert monetary values to integer paisa to avoid floating-point errors.
const toCents = (value) => {
  const normalized = String(value);

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw createPaymentError("Invalid monetary amount.", 400);
  }

  const [whole, fraction = ""] = normalized.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
};

const fromCents = (cents) => (cents / 100).toFixed(2);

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
  refunds: {
    orderBy: {
      createdAt: "asc",
    },
    include: {
      processedBy: {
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

// PARTIALLY_PAID is retained only for compatibility with older records.
// New individual payments must be approved as PAID or marked FAILED.
const successfulStatuses = ["PAID", "PARTIALLY_PAID"];

const allowedPaymentTransitions = {
  PENDING: ["PAID", "FAILED"],
  PARTIALLY_PAID: ["PAID", "FAILED"],
  PAID: [],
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
    select: {
      id: true,
    },
  });

  if (!admins.length) return;

  await tx.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      ...notification,
    })),
  });
};

const getRefundedCents = (payment) =>
  (payment.refunds || []).reduce(
    (sum, refund) => sum + toCents(refund.amount),
    0,
  );

const getNetPaidCents = (payment) => {
  if (!successfulStatuses.includes(payment.status)) {
    return 0;
  }

  return Math.max(0, toCents(payment.amount) - getRefundedCents(payment));
};

const getReservedAmount = (payments) =>
  payments.reduce((sum, payment) => {
    if (payment.status === "PENDING") {
      return sum + toCents(payment.amount);
    }

    return sum + getNetPaidCents(payment);
  }, 0);

const syncOrderPaymentStatus = async (tx, orderId) => {
  const payments = await tx.payment.findMany({
    where: {
      orderId,
    },
    include: {
      refunds: {
        select: {
          amount: true,
        },
      },
    },
  });

  const netPaidCents = payments.reduce(
    (sum, payment) => sum + getNetPaidCents(payment),
    0,
  );

  const order = await tx.laundryOrder.findUnique({
    where: {
      id: orderId,
    },
    select: {
      total: true,
    },
  });

  if (!order) {
    throw createPaymentError("Order not found.", 404);
  }

  const orderTotalCents = toCents(order.total);

  let paymentStatus = "PENDING";

  if (netPaidCents >= orderTotalCents) {
    paymentStatus = "PAID";
  } else if (netPaidCents > 0) {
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
    where: {
      id: orderId,
    },
    data: {
      paymentStatus,
    },
  });

  return paymentStatus;
};

const notifyCustomer = async (tx, customerId, notification) => {
  await tx.notification.create({
    data: {
      userId: customerId,
      ...notification,
    },
  });
};

export const paymentService = {
  // ==========================================
  // CUSTOMER PAYMENT CREATION
  // ==========================================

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
        where: {
          orderId,
        },
        include: {
          refunds: {
            select: {
              amount: true,
            },
          },
        },
      });

      const reservedCents = getReservedAmount(existingPayments);
      const remainingCents = toCents(order.total) - reservedCents;
      const requestedCents = toCents(amount);

      if (remainingCents <= 0) {
        throw createPaymentError(
          "The order has no remaining payment balance.",
          400,
        );
      }

      if (requestedCents > remainingCents) {
        throw createPaymentError(
          `Payment exceeds the remaining balance of ${fromCents(Math.max(0, remainingCents))}.`,
          400,
        );
      }

      const payment = await tx.payment.create({
        data: {
          orderId,
          amount: fromCents(requestedCents),
          method,
          status: "PENDING",
          reference: reference?.trim() || null,
          notes: notes?.trim() || null,
        },
        include: paymentInclude,
      });

      await notifyAdmins(tx, {
        title: "New Payment Received",
        message: `A payment of ${fromCents(requestedCents)} was submitted for order ${order.orderNumber}.`,
        type: "PAYMENT",
        link: "/admin/payments",
        metadata: {
          paymentId: payment.id,
          orderId: order.id,
          orderNumber: order.orderNumber,
          amount: fromCents(requestedCents),
          status: "PENDING",
        },
      });

      return payment;
    });
  },

  // ==========================================
  // CUSTOMER PAYMENT HISTORY
  // ==========================================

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

  // ==========================================
  // ADMIN PAYMENT MANAGEMENT
  // ==========================================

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
      prisma.payment.count({
        where,
      }),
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

  // ==========================================
  // UPDATE PAYMENT STATUS
  // ==========================================

  updatePaymentStatus: async (paymentId, newStatus, data = {}) => {
    if (newStatus === "REFUNDED") {
      throw createPaymentError(
        "Use the refund operation to process refunds. Refunds must have a recorded amount and reason.",
        400,
      );
    }

    if (newStatus === "PARTIALLY_PAID") {
      throw createPaymentError(
        "Individual payments must be approved in full. Use multiple payment records for partial order payments.",
        400,
      );
    }

    return runSerializableTransaction(async (tx) => {
      const existingPayment = await tx.payment.findUnique({
        where: {
          id: paymentId,
        },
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

      if (newStatus === "PAID") {
        const otherPayments = await tx.payment.findMany({
          where: {
            orderId: existingPayment.orderId,
            id: {
              not: paymentId,
            },
          },
          include: {
            refunds: {
              select: {
                amount: true,
              },
            },
          },
        });

        const reservedCents = getReservedAmount(otherPayments);
        const remainingCents =
          toCents(existingPayment.order.total) - reservedCents;

        if (toCents(existingPayment.amount) > remainingCents) {
          throw createPaymentError(
            `Payment approval exceeds the remaining order balance of ${fromCents(Math.max(0, remainingCents))}.`,
            409,
          );
        }
      }

      const updatedPayment = await tx.payment.update({
        where: {
          id: paymentId,
        },
        data: {
          status: newStatus,
          paidAt: newStatus === "PAID" ? new Date() : null,

          ...(data.transactionId !== undefined
            ? {
                transactionId: data.transactionId?.trim() || null,
              }
            : {}),

          ...(data.reference !== undefined
            ? {
                reference: data.reference?.trim() || null,
              }
            : {}),

          ...(data.notes !== undefined
            ? {
                notes: data.notes?.trim() || null,
              }
            : {}),
        },
        include: paymentInclude,
      });

      const orderPaymentStatus = await syncOrderPaymentStatus(
        tx,
        existingPayment.orderId,
      );

      await notifyCustomer(tx, existingPayment.order.customerId, {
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
      });

      return {
        payment: updatedPayment,
        orderPaymentStatus,
      };
    });
  },

  // ==========================================
  // PROCESS FULL OR PARTIAL REFUND
  // ==========================================

  processPaymentRefund: async (paymentId, adminId, data = {}) => {
    const { amount, reason } = data;

    if (!adminId) {
      throw createPaymentError(
        "The refund processor could not be identified.",
        400,
      );
    }

    if (!reason?.trim()) {
      throw createPaymentError("A refund reason is required.", 400);
    }

    const requestedRefundCents = toCents(amount);

    if (requestedRefundCents <= 0) {
      throw createPaymentError("Refund amount must be greater than zero.", 400);
    }

    return runSerializableTransaction(async (tx) => {
      const existingPayment = await tx.payment.findUnique({
        where: {
          id: paymentId,
        },
        include: paymentInclude,
      });

      if (!existingPayment) {
        throw createPaymentError("Payment not found.", 404);
      }

      if (!successfulStatuses.includes(existingPayment.status)) {
        throw createPaymentError(
          "Only approved payments can be refunded.",
          400,
        );
      }

      const paymentAmountCents = toCents(existingPayment.amount);
      const alreadyRefundedCents = getRefundedCents(existingPayment);
      const refundableCents = paymentAmountCents - alreadyRefundedCents;

      if (refundableCents <= 0) {
        throw createPaymentError(
          "This payment has already been fully refunded.",
          409,
        );
      }

      if (requestedRefundCents > refundableCents) {
        throw createPaymentError(
          `Refund exceeds the remaining refundable amount of ${fromCents(refundableCents)}.`,
          400,
        );
      }

      const refund = await tx.paymentRefund.create({
        data: {
          paymentId,
          processedById: adminId,
          amount: fromCents(requestedRefundCents),
          reason: reason.trim(),
        },
        include: {
          processedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      const totalRefundedCents = alreadyRefundedCents + requestedRefundCents;

      const fullyRefunded = totalRefundedCents >= paymentAmountCents;

      const updatedPayment = await tx.payment.update({
        where: {
          id: paymentId,
        },
        data: {
          ...(fullyRefunded
            ? {
                status: "REFUNDED",
              }
            : {}),
        },
        include: paymentInclude,
      });

      const orderPaymentStatus = await syncOrderPaymentStatus(
        tx,
        existingPayment.orderId,
      );

      await notifyCustomer(tx, existingPayment.order.customerId, {
        title: "Payment Refund Processed",
        message: `A refund of ${fromCents(requestedRefundCents)} has been processed for order ${existingPayment.order.orderNumber}.`,
        type: "PAYMENT",
        link: `/orders/${existingPayment.orderId}`,
        metadata: {
          paymentId,
          refundId: refund.id,
          orderId: existingPayment.orderId,
          orderNumber: existingPayment.order.orderNumber,
          refundAmount: fromCents(requestedRefundCents),
          totalRefunded: fromCents(totalRefundedCents),
          remainingRefundable: fromCents(
            paymentAmountCents - totalRefundedCents,
          ),
          fullyRefunded,
          orderPaymentStatus,
        },
      });

      await notifyAdmins(tx, {
        title: "Payment Refund Processed",
        message: `A refund of ${fromCents(requestedRefundCents)} was processed for payment on order ${existingPayment.order.orderNumber}.`,
        type: "PAYMENT",
        link: "/admin/payments",
        metadata: {
          paymentId,
          refundId: refund.id,
          orderId: existingPayment.orderId,
          orderNumber: existingPayment.order.orderNumber,
          refundAmount: fromCents(requestedRefundCents),
          processedById: adminId,
          fullyRefunded,
        },
      });

      return {
        payment: updatedPayment,
        refund,
        orderPaymentStatus,
        refundSummary: {
          originalAmount: fromCents(paymentAmountCents),
          totalRefunded: fromCents(totalRefundedCents),
          remainingRefundable: fromCents(
            paymentAmountCents - totalRefundedCents,
          ),
          fullyRefunded,
        },
      };
    });
  },
};
