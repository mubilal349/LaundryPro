import apiClient from "./api/apiClient";

const unwrapData = (response) => response?.data ?? {};

export const analyticsService = {
  getDashboardOverview: async () => {
    const response = await apiClient.get("/analytics/overview");
    return unwrapData(response);
  },

  getOrderStatistics: async () => {
    const response = await apiClient.get("/analytics/orders");
    return unwrapData(response);
  },

  getRevenueReport: async (period = "month") => {
    const params = new URLSearchParams({ period });
    const response = await apiClient.get(
      `/analytics/revenue?${params.toString()}`,
    );
    return unwrapData(response);
  },

  getPopularServices: async () => {
    const response = await apiClient.get("/analytics/popular-services");
    return unwrapData(response);
  },

  getStaffPerformance: async () => {
    const response = await apiClient.get("/analytics/staff-performance");
    return unwrapData(response);
  },
};

export default analyticsService;
