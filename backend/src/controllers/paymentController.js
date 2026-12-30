import { paymentService } from "../services/paymentService.js";

const sendError = (res, error, fallbackMessage) => {
  const message = error.message || fallbackMessage;

  const statusCode =
    error.statusCode ||
    (message === "Payment not found." || message === "Order not found."
      ? 404
      : message.includes("already") ||
          message.includes("exceeds") ||
          message.includes("remaining balance") ||
          message.includes("cancelled") ||
          message.includes("transition") ||
          message.includes("cannot") ||
          message.includes("must be") ||
          message.includes("refund") ||
          message.includes("Refund")
        ? 400
        : 500);

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? fallbackMessage : message,
  });
};

// ==========================================
// CUSTOMER PAYMENTS
// ==========================================

export const createCustomerPayment = async (req, res) => {
  try {
    const { orderId, amount, method, reference, notes } = req.validated.body;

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
    return sendError(res, error, "Failed to create payment.");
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
    return sendError(res, error, "Failed to retrieve payment history.");
  }
};

export const getCustomerPaymentById = async (req, res) => {
  try {
    const { paymentId } = req.validated.params;

    const payment = await paymentService.getCustomerPaymentById(
      req.user.id,
      paymentId,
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
    return sendError(res, error, "Failed to retrieve payment.");
  }
};

// ==========================================
// ADMIN PAYMENTS
// ==========================================

export const getAllPayments = async (req, res) => {
  try {
    const { status, method, page, limit } = req.validated.query;

    const result = await paymentService.getAllPayments({
      status,
      method,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Payments retrieved successfully.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error, "Failed to retrieve payments.");
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentId } = req.validated.params;
    const { status, transactionId, reference, notes } = req.validated.body;

    const result = await paymentService.updatePaymentStatus(paymentId, status, {
      transactionId,
      reference,
      notes,
    });

    return res.status(200).json({
      success: true,
      message: "Payment status updated successfully.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error, "Failed to update payment status.");
  }
};

// ==========================================
// ADMIN PAYMENT REFUNDS
// ==========================================

export const processPaymentRefund = async (req, res) => {
  try {
    const { paymentId } = req.validated.params;
    const { amount, reason } = req.validated.body;

    const result = await paymentService.processPaymentRefund(
      paymentId,
      req.user.id,
      {
        amount,
        reason,
      },
    );

    return res.status(201).json({
      success: true,
      message: result.refundSummary.fullyRefunded
        ? "Full payment refund processed successfully."
        : "Partial payment refund processed successfully.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error, "Failed to process payment refund.");
  }
};
