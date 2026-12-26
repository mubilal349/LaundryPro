import { orderService } from "../services/orderService.js";

const validStatuses = [
  "DRAFT",
  "PENDING",
  "CONFIRMED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "PROCESSING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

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

  if (message.includes("unavailable") || message.includes("can be cancelled")) {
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
    const { addressId, items, scheduledPickupAt, customerNotes } = req.body;

    if (
      typeof addressId !== "string" ||
      !addressId.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid address and at least one order item are required.",
      });
    }

    const serviceIds = items.map((item) => item?.serviceId);

    if (
      serviceIds.some((id) => typeof id !== "string" || !id.trim()) ||
      new Set(serviceIds).size !== serviceIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Each order item must have a unique valid service ID.",
      });
    }

    const invalidItem = items.some((item) => {
      const quantity = Number(item?.quantity);

      return (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        (item.notes !== undefined && typeof item.notes !== "string")
      );
    });

    if (invalidItem) {
      return res.status(400).json({
        success: false,
        message: "Each item must have a valid positive quantity.",
      });
    }

    if (
      scheduledPickupAt !== undefined &&
      (!Number.isFinite(Date.parse(scheduledPickupAt)) ||
        new Date(scheduledPickupAt) <= new Date())
    ) {
      return res.status(400).json({
        success: false,
        message: "Scheduled pickup must be a valid future date and time.",
      });
    }

    if (customerNotes !== undefined && typeof customerNotes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Customer notes must be text.",
      });
    }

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
    const order = await orderService.getCustomerOrderById(
      req.user.id,
      req.params.orderId,
    );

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
    const order = await orderService.cancelCustomerOrder(
      req.user.id,
      req.params.orderId,
    );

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
    const status = req.query.status;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 10);

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status filter.",
      });
    }

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Page must be positive and limit must be between 1 and 100.",
      });
    }

    const result = await orderService.getAllOrders({
      status,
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
    const { status, note } = req.body;

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "A valid order status is required.",
      });
    }

    if (note !== undefined && typeof note !== "string") {
      return res.status(400).json({
        success: false,
        message: "Status note must be text.",
      });
    }

    const order = await orderService.updateOrderStatus(
      req.params.orderId,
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
