import { paymentService } from "../services/paymentService.js";

const paymentMethods = ["CASH", "CARD", "BANK_TRANSFER", "ONLINE"];

const paymentStatuses = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_PAID",
];

const getPagination = (query) => {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Invalid pagination parameters.");
  }

  return { page, limit };
};

export const createCustomerPayment = async (req, res) => {
  try {
    const { orderId, amount, method, reference, notes } = req.body;

    if (
      !orderId ||
      typeof orderId !== "string" ||
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !method ||
      !paymentMethods.includes(method)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid order, amount, and payment method.",
      });
    }

    if (
      reference !== undefined &&
      (typeof reference !== "string" || reference.length > 255)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment reference.",
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== "string" || notes.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment notes must be 1000 characters or fewer.",
      });
    }

    const payment = await paymentService.createCustomerPayment(req.user.id, {
      orderId,
      amount,
      method,
      reference,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Payment record created successfully.",
      data: { payment },
    });
  } catch (error) {
    const message = error.message || "Failed to create payment.";

    const statusCode =
      message === "Order not found."
        ? 404
        : message.includes("exceeds the remaining balance") ||
            message.includes("cancelled orders")
          ? 400
          : 500;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

export const getCustomerPayments = async (req, res) => {
  try {
    const payments = await paymentService.getCustomerPayments(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Payment history retrieved successfully.",
      data: { payments },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve payment history.",
    });
  }
};

export const getCustomerPaymentById = async (req, res) => {
  try {
    const payment = await paymentService.getCustomerPaymentById(
      req.user.id,
      req.params.paymentId,
    );

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment details retrieved successfully.",
      data: { payment },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve payment.",
    });
  }
};

export const getAllPayments = async (req, res) => {
  try {
    const { status, method } = req.query;

    if (status && !paymentStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status filter.",
      });
    }

    if (method && !paymentMethods.includes(method)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method filter.",
      });
    }

    const pagination = getPagination(req.query);

    const result = await paymentService.getAllPayments({
      status,
      method,
      ...pagination,
    });

    return res.status(200).json({
      success: true,
      message: "Payments retrieved successfully.",
      data: result,
    });
  } catch (error) {
    const isPaginationError =
      error.message === "Invalid pagination parameters.";

    return res.status(isPaginationError ? 400 : 500).json({
      success: false,
      message: error.message || "Failed to retrieve payments.",
    });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { status, transactionId, reference, notes } = req.body;

    if (!status || !paymentStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "A valid payment status is required.",
      });
    }

    if (
      transactionId !== undefined &&
      (typeof transactionId !== "string" || transactionId.length > 255)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID.",
      });
    }

    if (
      reference !== undefined &&
      (typeof reference !== "string" || reference.length > 255)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment reference.",
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== "string" || notes.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment notes must be 1000 characters or fewer.",
      });
    }

    const result = await paymentService.updatePaymentStatus(
      req.params.paymentId,
      status,
      { transactionId, reference, notes },
    );

    return res.status(200).json({
      success: true,
      message: "Payment status updated successfully.",
      data: result,
    });
  } catch (error) {
    const message = error.message || "Failed to update payment status.";

    return res.status(message === "Payment not found." ? 404 : 500).json({
      success: false,
      message,
    });
  }
};
