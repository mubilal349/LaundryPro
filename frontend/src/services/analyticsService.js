import apiClient from "./api/apiClient";

export const analyticsService = {
  getDashboardOverview: async () => {
    const response = await apiClient.get("/analytics/overview");
    return response?.data ?? {};
  },

  getOrderStatistics: async () => {
    const response = await apiClient.get("/analytics/orders");
    return response?.data ?? {};
  },
};
