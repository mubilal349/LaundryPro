import apiClient from "./api/apiClient";

const buildServiceQuery = ({ categoryId, search } = {}) => {
  const params = new URLSearchParams();

  if (categoryId) {
    params.set("categoryId", categoryId);
  }

  if (search?.trim()) {
    params.set("search", search.trim());
  }

  const query = params.toString();

  return query ? `?${query}` : "";
};

export const serviceCatalogService = {
  // Public catalog methods
  getCategories: async () => {
    const response = await apiClient.get("/services/categories");

    return response?.data?.categories ?? [];
  },

  getServices: async (filters = {}) => {
    const response = await apiClient.get(
      `/services${buildServiceQuery(filters)}`,
    );

    return response?.data?.services ?? [];
  },

  getServiceById: async (serviceId) => {
    const response = await apiClient.get(`/services/${serviceId}`);

    return response?.data?.service ?? null;
  },

  // Admin category management
  getAdminCategories: async () => {
    const response = await apiClient.get("/services/admin/categories");

    return response?.data?.categories ?? [];
  },

  createCategory: async (categoryData) => {
    const response = await apiClient.post("/services/categories", categoryData);

    return response?.data?.category ?? null;
  },

  updateCategory: async (categoryId, categoryData) => {
    const response = await apiClient.patch(
      `/services/categories/${categoryId}`,
      categoryData,
    );

    return response?.data?.category ?? null;
  },

  deleteCategory: async (categoryId) => {
    return apiClient.delete(`/services/categories/${categoryId}`);
  },

  // Admin service management
  getAdminServices: async (filters = {}) => {
    const response = await apiClient.get(
      `/services/admin${buildServiceQuery(filters)}`,
    );

    return response?.data?.services ?? [];
  },

  createService: async (serviceData) => {
    const response = await apiClient.post("/services", serviceData);

    return response?.data?.service ?? null;
  },

  updateService: async (serviceId, serviceData) => {
    const response = await apiClient.patch(
      `/services/${serviceId}`,
      serviceData,
    );

    return response?.data?.service ?? null;
  },

  deactivateService: async (serviceId) => {
    return apiClient.delete(`/services/${serviceId}`);
  },
};
