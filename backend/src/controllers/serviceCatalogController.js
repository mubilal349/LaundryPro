import { serviceCatalogService } from "../services/serviceCatalogService.js";

const SERVICE_UNITS = ["PER_KG", "PER_ITEM", "PER_LOAD"];

const sendError = (res, error, message) => {
  console.error(message, error);

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "A record with these details already exists.",
    });
  }

  return res.status(500).json({
    success: false,
    message,
  });
};

const validateText = (value, maxLength = 255) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= maxLength;

const validateOptionalText = (value, maxLength = 1000) =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && value.length <= maxLength);

const validateCategory = (body, isUpdate = false) => {
  const allowed = ["name", "description", "imageUrl", "isActive"];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "A valid JSON object is required.";
  }

  const keys = Object.keys(body);

  if (!keys.length || keys.some((key) => !allowed.includes(key))) {
    return "Invalid or missing category fields.";
  }

  if (!isUpdate && !validateText(body.name, 100)) {
    return "Category name is required and must not exceed 100 characters.";
  }

  if (
    isUpdate &&
    Object.hasOwn(body, "name") &&
    !validateText(body.name, 100)
  ) {
    return "Category name must be between 1 and 100 characters.";
  }

  if (!validateOptionalText(body.description)) {
    return "Description must be a string or null.";
  }

  if (!validateOptionalText(body.imageUrl, 2048)) {
    return "Image URL must be a string or null.";
  }

  if (Object.hasOwn(body, "isActive") && typeof body.isActive !== "boolean") {
    return "isActive must be a boolean.";
  }

  return null;
};

const validateService = (body, isUpdate = false) => {
  const allowed = [
    "categoryId",
    "name",
    "description",
    "imageUrl",
    "pricePerUnit",
    "unit",
    "estimatedHours",
    "isActive",
  ];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "A valid JSON object is required.";
  }

  const keys = Object.keys(body);

  if (!keys.length || keys.some((key) => !allowed.includes(key))) {
    return "Invalid or missing service fields.";
  }

  const required = [
    "categoryId",
    "name",
    "pricePerUnit",
    "unit",
    "estimatedHours",
  ];

  if (!isUpdate) {
    for (const field of required) {
      if (!Object.hasOwn(body, field)) {
        return `${field} is required.`;
      }
    }
  }

  if (
    Object.hasOwn(body, "categoryId") &&
    !validateText(body.categoryId, 100)
  ) {
    return "A valid categoryId is required.";
  }

  if (Object.hasOwn(body, "name") && !validateText(body.name, 150)) {
    return "Service name must be between 1 and 150 characters.";
  }

  if (
    Object.hasOwn(body, "description") &&
    !validateOptionalText(body.description)
  ) {
    return "Description must be a string or null.";
  }

  if (
    Object.hasOwn(body, "imageUrl") &&
    !validateOptionalText(body.imageUrl, 2048)
  ) {
    return "Image URL must be a string or null.";
  }

  if (Object.hasOwn(body, "pricePerUnit")) {
    const price = Number(body.pricePerUnit);

    if (!Number.isFinite(price) || price <= 0 || price > 99999999) {
      return "pricePerUnit must be a positive valid number.";
    }
  }

  if (Object.hasOwn(body, "unit") && !SERVICE_UNITS.includes(body.unit)) {
    return `unit must be one of: ${SERVICE_UNITS.join(", ")}.`;
  }

  if (Object.hasOwn(body, "estimatedHours")) {
    if (
      !Number.isInteger(body.estimatedHours) ||
      body.estimatedHours < 1 ||
      body.estimatedHours > 8760
    ) {
      return "estimatedHours must be an integer between 1 and 8760.";
    }
  }

  if (Object.hasOwn(body, "isActive") && typeof body.isActive !== "boolean") {
    return "isActive must be a boolean.";
  }

  return null;
};

const cleanOptionalFields = (data) => {
  const cleaned = { ...data };

  for (const key of ["description", "imageUrl"]) {
    if (typeof cleaned[key] === "string") {
      cleaned[key] = cleaned[key].trim();
    }
  }

  return cleaned;
};

// ==========================================
// PUBLIC CATEGORY HANDLERS
// ==========================================

export const getCategories = async (req, res) => {
  try {
    const categories = await serviceCatalogService.getCategories();

    return res.status(200).json({
      success: true,
      message: "Service categories retrieved successfully.",
      data: { categories },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve service categories.");
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const category = await serviceCatalogService.getCategoryById(
      req.params.categoryId,
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Service category not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service category retrieved successfully.",
      data: { category },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve service category.");
  }
};

// ==========================================
// ADMIN CATEGORY HANDLERS
// ==========================================

export const getAdminCategories = async (req, res) => {
  try {
    const categories = await serviceCatalogService.getCategories(true);

    return res.status(200).json({
      success: true,
      message: "All service categories retrieved successfully.",
      data: { categories },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve service categories.");
  }
};

export const createCategory = async (req, res) => {
  const validationError = validateCategory(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const category = await serviceCatalogService.createCategory(
      cleanOptionalFields(req.body),
    );

    return res.status(201).json({
      success: true,
      message: "Service category created successfully.",
      data: { category },
    });
  } catch (error) {
    return sendError(res, error, "Unable to create service category.");
  }
};

export const updateCategory = async (req, res) => {
  const validationError = validateCategory(req.body, true);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const category = await serviceCatalogService.updateCategory(
      req.params.categoryId,
      cleanOptionalFields(req.body),
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Service category not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service category updated successfully.",
      data: { category },
    });
  } catch (error) {
    return sendError(res, error, "Unable to update service category.");
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const result = await serviceCatalogService.deleteCategory(
      req.params.categoryId,
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Service category not found.",
      });
    }

    if (result.conflict) {
      return res.status(409).json({
        success: false,
        message:
          "This category contains services. Deactivate or move its services before deleting it.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service category deleted successfully.",
    });
  } catch (error) {
    return sendError(res, error, "Unable to delete service category.");
  }
};

// ==========================================
// PUBLIC SERVICE HANDLERS
// ==========================================

export const getServices = async (req, res) => {
  const { categoryId, search } = req.query;

  if (
    (categoryId !== undefined && !validateText(categoryId, 100)) ||
    (search !== undefined &&
      (typeof search !== "string" || search.trim().length > 100))
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid categoryId or search query.",
    });
  }

  try {
    const services = await serviceCatalogService.getServices({
      categoryId,
      search: search?.trim(),
    });

    return res.status(200).json({
      success: true,
      message: "Laundry services retrieved successfully.",
      data: {
        count: services.length,
        services,
      },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve laundry services.");
  }
};

export const getServiceById = async (req, res) => {
  try {
    const service = await serviceCatalogService.getServiceById(
      req.params.serviceId,
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Laundry service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Laundry service retrieved successfully.",
      data: { service },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve laundry service.");
  }
};

// ==========================================
// ADMIN SERVICE HANDLERS
// ==========================================

export const getAdminServices = async (req, res) => {
  const { categoryId, search } = req.query;

  if (
    (categoryId !== undefined && !validateText(categoryId, 100)) ||
    (search !== undefined &&
      (typeof search !== "string" || search.trim().length > 100))
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid categoryId or search query.",
    });
  }

  try {
    const services = await serviceCatalogService.getServices({
      categoryId,
      search: search?.trim(),
      includeInactive: true,
    });

    return res.status(200).json({
      success: true,
      message: "All laundry services retrieved successfully.",
      data: {
        count: services.length,
        services,
      },
    });
  } catch (error) {
    return sendError(res, error, "Unable to retrieve laundry services.");
  }
};

export const createService = async (req, res) => {
  const validationError = validateService(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const service = await serviceCatalogService.createService(
      cleanOptionalFields(req.body),
    );

    if (service.categoryNotFound) {
      return res.status(404).json({
        success: false,
        message: "The selected service category does not exist.",
      });
    }

    if (service.categoryInactive) {
      return res.status(400).json({
        success: false,
        message: "Cannot create a service under an inactive category.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Laundry service created successfully.",
      data: { service },
    });
  } catch (error) {
    return sendError(res, error, "Unable to create laundry service.");
  }
};

export const updateService = async (req, res) => {
  const validationError = validateService(req.body, true);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const service = await serviceCatalogService.updateService(
      req.params.serviceId,
      cleanOptionalFields(req.body),
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Laundry service not found.",
      });
    }

    if (service.categoryNotFound) {
      return res.status(404).json({
        success: false,
        message: "The selected service category does not exist.",
      });
    }

    if (service.categoryInactive) {
      return res.status(400).json({
        success: false,
        message: "Cannot assign a service to an inactive category.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Laundry service updated successfully.",
      data: { service },
    });
  } catch (error) {
    return sendError(res, error, "Unable to update laundry service.");
  }
};

export const deactivateService = async (req, res) => {
  try {
    const service = await serviceCatalogService.deactivateService(
      req.params.serviceId,
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Laundry service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Laundry service deactivated successfully.",
      data: { service },
    });
  } catch (error) {
    return sendError(res, error, "Unable to deactivate laundry service.");
  }
};
