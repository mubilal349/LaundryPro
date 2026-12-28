import { orderService } from "../services/orderService.js";

const handleError = (res, error) => {
  const message = error.message || "Something went wrong.";

  if (
    message === "Order not found." ||
    message === "The selected address was not found."
  ) {
    return res.status(404).json({
      success: false,
      message,
    });
  }

  if (
    message.includes("unavailable") ||
    message.includes("can be cancelled") ||
    message.includes("status") ||
    message.includes("transition")
  ) {
    return res.status(400).json({
      success: false,
      message,
    });
  }

  console.error("Order controller error:", error);

  return res.status(500).json({
    success: false,
    message: "Unable to process your order request.",
  });
};

export const createOrder = async (req, res) => {
  try {
    const { addressId, items, scheduledPickupAt, customerNotes } =
      req.validated.body;

    const order = await orderService.createOrder(req.user.id, {
      addressId,
      items,
      scheduledPickupAt,
      customerNotes,
    });

    return res.status(201).json({
      success: true,
      message: "Laundry order created successfully.",
      data: { order },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getCustomerOrders = async (req, res) => {
  try {
    const orders = await orderService.getCustomerOrders(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Your orders retrieved successfully.",
      results: orders.length,
      data: { orders },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getCustomerOrderById = async (req, res) => {
  try {
    const { orderId } = req.validated.params;

    const order = await orderService.getCustomerOrderById(req.user.id, orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order details retrieved successfully.",
      data: { order },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const cancelCustomerOrder = async (req, res) => {
  try {
    const { orderId } = req.validated.params;

    const order = await orderService.cancelCustomerOrder(req.user.id, orderId);

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: { order },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const { search, status, paymentStatus, dateFrom, dateTo, page, limit } =
      req.validated.query;

    const result = await orderService.getAllOrders({
      search,
      status,
      paymentStatus,
      dateFrom,
      dateTo,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Orders retrieved successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.validated.params;
    const { status, note } = req.validated.body;

    const order = await orderService.updateOrderStatus(
      orderId,
      req.user.id,
      status,
      note,
    );

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      data: { order },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
