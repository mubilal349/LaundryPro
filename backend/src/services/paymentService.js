import { prisma } from "../config/prisma.js";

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
    .filter((payment) => ["PAID", "PARTIALLY_PAID"].includes(payment.status))
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const order = await tx.laundryOrder.findUnique({
    where: { id: orderId },
    select: { total: true },
  });

  if (!order) {
    throw new Error("Order not found.");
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
    paymentStatus = "FAILED";
  }

  await tx.laundryOrder.update({
    where: { id: orderId },
    data: { paymentStatus },
  });

  return paymentStatus;
};

export const paymentService = {
  createCustomerPayment: async (customerId, data) => {
    const { orderId, amount, method, reference, notes } = data;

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

      if (order.status === "CANCELLED") {
        throw new Error("Payments cannot be added to cancelled orders.");
      }

      const existingPayments = await tx.payment.findMany({
        where: {
          orderId,
          status: {
            in: ["PAID", "PARTIALLY_PAID"],
          },
        },
      });

      const paidAmount = existingPayments.reduce(
        (sum, payment) => sum + Number(payment.amount),
        0,
      );

      const remainingAmount = Number(order.total) - paidAmount;

      if (amount > remainingAmount) {
        throw new Error(
          `Payment exceeds the remaining balance of ${remainingAmount}.`,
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
    return prisma.$transaction(async (tx) => {
      const existingPayment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: paymentInclude,
      });

      if (!existingPayment) {
        throw new Error("Payment not found.");
      }

      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: newStatus,
          ...(newStatus === "PAID" || newStatus === "PARTIALLY_PAID"
            ? { paidAt: new Date() }
            : {}),
          ...(data.transactionId !== undefined
            ? { transactionId: data.transactionId || null }
            : {}),
          ...(data.reference !== undefined
            ? { reference: data.reference || null }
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
