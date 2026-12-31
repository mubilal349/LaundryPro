import { fulfillmentService } from "../services/fulfillmentService.js";

const getErrorStatus = (message = "") => {
  if (
    message === "Order not found." ||
    message === "Fulfillment not found." ||
    message === "Active staff member not found."
  ) {
    return 404;
  }

  if (
    message.includes("cannot") ||
    message.includes("only update") ||
    message.includes("already finalized") ||
    message.includes("already assigned") ||
    message.includes("does not belong") ||
    message.includes("cancelled order") ||
    message.includes("Invalid fulfillment status transition") ||
    message.includes("OTP verification is required") ||
    message.includes("OTP must be verified")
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
    const { fulfillmentId } = req.validated.params;

    const fulfillment = await fulfillmentService.getCustomerFulfillmentById(
      req.user.id,
      fulfillmentId,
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
    const { status, type, page, limit } = req.validated.query;

    const result = await fulfillmentService.getAllFulfillments({
      status,
      type,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Fulfillments retrieved successfully.",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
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
    const { orderId, addressId, type, scheduledAt, notes } = req.validated.body;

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
    const { fulfillmentId } = req.validated.params;
    const { staffId, reason } = req.validated.body;

    const fulfillment = await fulfillmentService.assignStaff(
      fulfillmentId,
      staffId,
      req.user.id,
      reason,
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
    const { fulfillmentId } = req.validated.params;
    const { scheduledAt, notes } = req.validated.body;

    const fulfillment = await fulfillmentService.updateSchedule(fulfillmentId, {
      scheduledAt,
      notes,
    });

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
    const { fulfillmentId } = req.validated.params;
    const { status, notes } = req.validated.body;

    const fulfillment = await fulfillmentService.updateFulfillmentStatus(
      fulfillmentId,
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
