import apiClient from "./api/apiClient";

export const fulfillmentService = {
  getMyTasks: async () => {
    const response = await apiClient.get("/fulfillments/staff/my-tasks");

    return response?.data?.fulfillments ?? [];
  },
};
