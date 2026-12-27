import { serviceCatalogService } from "../services/serviceCatalogService.js";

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

// Preserve existing optional text cleanup.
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
    const { categoryId } = req.validated.params;

    const category = await serviceCatalogService.getCategoryById(categoryId);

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
  try {
    const data = cleanOptionalFields(req.validated.body);

    const category = await serviceCatalogService.createCategory(data);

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
  try {
    const { categoryId } = req.validated.params;
    const data = cleanOptionalFields(req.validated.body);

    const category = await serviceCatalogService.updateCategory(
      categoryId,
      data,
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
    const { categoryId } = req.validated.params;

    const result = await serviceCatalogService.deleteCategory(categoryId);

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
  try {
    const { categoryId, search } = req.validated.query;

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
    const { serviceId } = req.validated.params;

    const service = await serviceCatalogService.getServiceById(serviceId);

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
  try {
    const { categoryId, search } = req.validated.query;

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
  try {
    const data = cleanOptionalFields(req.validated.body);

    const service = await serviceCatalogService.createService(data);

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
  try {
    const { serviceId } = req.validated.params;
    const data = cleanOptionalFields(req.validated.body);

    const service = await serviceCatalogService.updateService(serviceId, data);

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
    const { serviceId } = req.validated.params;

    const service = await serviceCatalogService.deactivateService(serviceId);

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
