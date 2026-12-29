import apiClient from "./api/apiClient";

export const fulfillmentService = {
  getMyTasks: async () => {
    const response = await apiClient.get("/fulfillments/staff/my-tasks");
    return response?.data?.fulfillments ?? [];
  },

  updateMyTaskStatus: async (fulfillmentId, data) => {
    const response = await apiClient.patch(
      `/fulfillments/staff/${fulfillmentId}/status`,
      data,
    );

    return response?.data?.fulfillment ?? null;
  },

  getAdminFulfillments: async (filters = {}) => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    });

    const query = params.toString();
    const endpoint = query
      ? `/fulfillments/admin?${query}`
      : "/fulfillments/admin";

    const response = await apiClient.get(endpoint);

    return {
      fulfillments: response?.data?.fulfillments ?? [],
      pagination: response?.data?.pagination ?? {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      },
    };
  },

  createFulfillment: async (data) => {
    const response = await apiClient.post("/fulfillments/admin", data);
    return response?.data?.fulfillment ?? null;
  },

  assignStaff: async (fulfillmentId, staffId) => {
    const response = await apiClient.patch(
      `/fulfillments/admin/${fulfillmentId}/assign`,
      { staffId },
    );

    return response?.data?.fulfillment ?? null;
  },

  updateSchedule: async (fulfillmentId, data) => {
    const response = await apiClient.patch(
      `/fulfillments/admin/${fulfillmentId}/schedule`,
      data,
    );

    return response?.data?.fulfillment ?? null;
  },

  updateStatus: async (fulfillmentId, data) => {
    const response = await apiClient.patch(
      `/fulfillments/admin/${fulfillmentId}/status`,
      data,
    );

    return response?.data?.fulfillment ?? null;
  },
};
