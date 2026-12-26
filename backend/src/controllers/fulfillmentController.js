import { fulfillmentService } from "../services/fulfillmentService.js";

const fulfillmentTypes = ["PICKUP", "DELIVERY"];

const fulfillmentStatuses = [
  "SCHEDULED",
  "ASSIGNED",
  "IN_TRANSIT",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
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

const validateSchedule = (value) => {
  if (!value || typeof value !== "string") {
    return false;
  }

  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date > new Date();
};

const getErrorStatus = (message) => {
  if (
    message === "Order not found." ||
    message === "Fulfillment not found." ||
    message === "Active staff member not found."
  ) {
    return 404;
  }

  if (
    message.includes("cannot") ||
    message.includes("cannot be") ||
    message.includes("only update") ||
    message.includes("already finalized") ||
    message.includes("does not belong") ||
    message.includes("cancelled order")
  ) {
    return 400;
  }

  return 500;
};

export const getCustomerFulfillments = async (req, res) => {
  try {
    const fulfillments = await fulfillmentService.getCustomerFulfillments(
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message: "Fulfillment schedules retrieved successfully.",
      data: { fulfillments },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve fulfillment schedules.",
    });
  }
};

export const getCustomerFulfillmentById = async (req, res) => {
  try {
    const fulfillment = await fulfillmentService.getCustomerFulfillmentById(
      req.user.id,
      req.params.fulfillmentId,
    );

    if (!fulfillment) {
      return res.status(404).json({
        success: false,
        message: "Fulfillment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Fulfillment details retrieved successfully.",
      data: { fulfillment },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve fulfillment.",
    });
  }
};

export const getAllFulfillments = async (req, res) => {
  try {
    const { status, type } = req.query;

    if (status && !fulfillmentStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fulfillment status filter.",
      });
    }

    if (type && !fulfillmentTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fulfillment type filter.",
      });
    }

    const pagination = getPagination(req.query);

    const result = await fulfillmentService.getAllFulfillments({
      status,
      type,
      ...pagination,
    });

    return res.status(200).json({
      success: true,
      message: "Fulfillments retrieved successfully.",
      data: result,
    });
  } catch (error) {
    const statusCode =
      error.message === "Invalid pagination parameters." ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to retrieve fulfillments.",
    });
  }
};

export const getStaffFulfillments = async (req, res) => {
  try {
    const fulfillments = await fulfillmentService.getStaffFulfillments(
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message: "Assigned fulfillment tasks retrieved successfully.",
      data: { fulfillments },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve assigned tasks.",
    });
  }
};

export const createFulfillment = async (req, res) => {
  try {
    const { orderId, addressId, type, scheduledAt, notes } = req.body;

    if (
      !orderId ||
      typeof orderId !== "string" ||
      !fulfillmentTypes.includes(type) ||
      !validateSchedule(scheduledAt)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid order, fulfillment type, and future schedule are required.",
      });
    }

    if (
      addressId !== undefined &&
      addressId !== null &&
      typeof addressId !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID.",
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== "string" || notes.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Notes must be 1000 characters or fewer.",
      });
    }

    if (type === "DELIVERY" && !addressId) {
      return res.status(400).json({
        success: false,
        message: "A delivery address is required.",
      });
    }

    const fulfillment = await fulfillmentService.createFulfillment({
      orderId,
      addressId,
      type,
      scheduledAt,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Fulfillment scheduled successfully.",
      data: { fulfillment },
    });
  } catch (error) {
    return res.status(getErrorStatus(error.message)).json({
      success: false,
      message: error.message || "Failed to schedule fulfillment.",
    });
  }
};

export const assignStaff = async (req, res) => {
  try {
    const { staffId } = req.body;

    if (!staffId || typeof staffId !== "string") {
      return res.status(400).json({
        success: false,
        message: "A valid staff ID is required.",
      });
    }

    const fulfillment = await fulfillmentService.assignStaff(
      req.params.fulfillmentId,
      staffId,
    );

    return res.status(200).json({
      success: true,
      message: "Staff assigned successfully.",
      data: { fulfillment },
    });
  } catch (error) {
    return res.status(getErrorStatus(error.message)).json({
      success: false,
      message: error.message || "Failed to assign staff.",
    });
  }
};

export const updateSchedule = async (req, res) => {
  try {
    const { scheduledAt, notes } = req.body;

    if (!validateSchedule(scheduledAt)) {
      return res.status(400).json({
        success: false,
        message: "A valid future schedule is required.",
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== "string" || notes.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Notes must be 1000 characters or fewer.",
      });
    }

    const fulfillment = await fulfillmentService.updateSchedule(
      req.params.fulfillmentId,
      { scheduledAt, notes },
    );

    return res.status(200).json({
      success: true,
      message: "Fulfillment schedule updated successfully.",
      data: { fulfillment },
    });
  } catch (error) {
    return res.status(getErrorStatus(error.message)).json({
      success: false,
      message: error.message || "Failed to update fulfillment schedule.",
    });
  }
};

export const updateFulfillmentStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;

    if (!status || !fulfillmentStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "A valid fulfillment status is required.",
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== "string" || notes.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Notes must be 1000 characters or fewer.",
      });
    }

    const fulfillment = await fulfillmentService.updateFulfillmentStatus(
      req.params.fulfillmentId,
      req.user,
      status,
      notes,
    );

    return res.status(200).json({
      success: true,
      message: "Fulfillment status updated successfully.",
      data: { fulfillment },
    });
  } catch (error) {
    return res.status(getErrorStatus(error.message)).json({
      success: false,
      message: error.message || "Failed to update fulfillment status.",
    });
  }
};
