import { customerService } from "../services/customerService.js";

const sendError = (res, error, message) => {
  console.error(message, error);

  return res.status(500).json({
    success: false,
    message,
  });
};

// GET /customers/me
export const getCustomerProfile = async (req, res) => {
  try {
    const user = await customerService.getProfile(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer profile retrieved successfully.",
      data: { user },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve customer profile.");
  }
};

// PATCH /customers/me
export const updateCustomerProfile = async (req, res) => {
  try {
    const updates = req.validated.body;

    const user = await customerService.updateProfile(req.user, updates);

    return res.status(200).json({
      success: true,
      message: "Customer profile updated successfully.",
      data: { user },
    });
  } catch (error) {
    return sendError(res, error, "Unable to update customer profile.");
  }
};

// GET /customers/me/addresses
export const getCustomerAddresses = async (req, res) => {
  try {
    const addresses = await customerService.getAddresses(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Customer addresses retrieved successfully.",
      data: {
        addresses,
        count: addresses.length,
      },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve customer addresses.");
  }
};

// POST /customers/me/addresses
export const createCustomerAddress = async (req, res) => {
  try {
    const addressData = req.validated.body;

    const address = await customerService.createAddress(
      req.user.id,
      addressData,
    );

    return res.status(201).json({
      success: true,
      message: "Address added successfully.",
      data: { address },
    });
  } catch (error) {
    return sendError(res, error, "Unable to add customer address.");
  }
};

// PATCH /customers/me/addresses/:addressId
export const updateCustomerAddress = async (req, res) => {
  try {
    const { addressId } = req.validated.params;
    const addressData = req.validated.body;

    const address = await customerService.updateAddress(
      req.user.id,
      addressId,
      addressData,
    );

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Address updated successfully.",
      data: { address },
    });
  } catch (error) {
    return sendError(res, error, "Unable to update customer address.");
  }
};

// DELETE /customers/me/addresses/:addressId
export const deleteCustomerAddress = async (req, res) => {
  try {
    const { addressId } = req.validated.params;

    const address = await customerService.deleteAddress(req.user.id, addressId);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully.",
    });
  } catch (error) {
    return sendError(res, error, "Unable to delete customer address.");
  }
};

// PATCH /customers/me/addresses/:addressId/default
export const setDefaultCustomerAddress = async (req, res) => {
  try {
    const { addressId } = req.validated.params;

    const address = await customerService.setDefaultAddress(
      req.user.id,
      addressId,
    );

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Default address updated successfully.",
      data: { address },
    });
  } catch (error) {
    return sendError(res, error, "Unable to update default address.");
  }
};
