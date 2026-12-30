import apiClient from "./api/apiClient";

export const staffService = {
  getProfile: async () => {
    const response = await apiClient.get("/staff/profile");
    return response?.data?.profile ?? null;
  },

  getPerformance: async () => {
    const response = await apiClient.get("/staff/performance");
    return (
      response?.data?.performance ?? {
        summary: {},
        recentTasks: [],
      }
    );
  },
};
