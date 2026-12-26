import { customerService } from "../services/customerService.js";

const sendError = (res, error, message) => {
  console.error(message, error);

  return res.status(500).json({
    success: false,
    message,
  });
};

const validateProfile = (body) => {
  const allowedFields = ["firstName", "lastName"];
  const updates = {};

  for (const key of Object.keys(body)) {
    if (!allowedFields.includes(key)) {
      return { error: `Field '${key}' cannot be updated.` };
    }

    if (
      typeof body[key] !== "string" ||
      !body[key].trim() ||
      body[key].trim().length > 100
    ) {
      return {
        error: `${key} must be a valid string of up to 100 characters.`,
      };
    }

    updates[key] = body[key].trim();
  }

  if (Object.keys(updates).length === 0) {
    return { error: "Provide at least one profile field to update." };
  }

  return { updates };
};

const requiredAddressFields = [
  "label",
  "recipientName",
  "phone",
  "addressLine1",
  "city",
];

const optionalAddressFields = [
  "addressLine2",
  "state",
  "postalCode",
  "instructions",
];

const validateAddress = (body, isUpdate = false) => {
  const allowedFields = [
    ...requiredAddressFields,
    ...optionalAddressFields,
    "isDefault",
  ];

  for (const key of Object.keys(body)) {
    if (!allowedFields.includes(key)) {
      return { error: `Field '${key}' is not allowed.` };
    }
  }

  for (const field of requiredAddressFields) {
    if (!isUpdate || Object.hasOwn(body, field)) {
      if (
        typeof body[field] !== "string" ||
        !body[field].trim() ||
        body[field].trim().length > 255
      ) {
        return {
          error: `${field} is required and must be a valid string.`,
        };
      }
    }
  }

  for (const field of optionalAddressFields) {
    if (Object.hasOwn(body, field)) {
      if (
        body[field] !== null &&
        (typeof body[field] !== "string" || body[field].length > 1000)
      ) {
        return {
          error: `${field} must be a valid string or null.`,
        };
      }
    }
  }

  if (Object.hasOwn(body, "isDefault") && typeof body.isDefault !== "boolean") {
    return { error: "isDefault must be a boolean." };
  }

  if (Object.keys(body).length === 0) {
    return { error: "Provide at least one address field." };
  }

  return { valid: true };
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
  const { updates, error } = validateProfile(req.body);

  if (error) {
    return res.status(400).json({
      success: false,
      message: error,
    });
  }

  try {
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
  const { error } = validateAddress(req.body);

  if (error) {
    return res.status(400).json({
      success: false,
      message: error,
    });
  }

  try {
    const address = await customerService.createAddress(req.user.id, req.body);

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
  const { error } = validateAddress(req.body, true);

  if (error) {
    return res.status(400).json({
      success: false,
      message: error,
    });
  }

  try {
    const address = await customerService.updateAddress(
      req.user.id,
      req.params.addressId,
      req.body,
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
    const address = await customerService.deleteAddress(
      req.user.id,
      req.params.addressId,
    );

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
    const address = await customerService.setDefaultAddress(
      req.user.id,
      req.params.addressId,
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
