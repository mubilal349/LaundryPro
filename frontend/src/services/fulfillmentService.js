import apiClient from "./api/apiClient";

export const fulfillmentService = {
  getMyTasks: async () => {
    const response = await apiClient.get("/fulfillments/staff/my-tasks");

    return response?.data?.fulfillments ?? [];
  },

  // Staff: start or complete an assigned fulfillment task.
  updateMyTaskStatus: async (fulfillmentId, payload) => {
    const response = await apiClient.patch(
      `/fulfillments/staff/${fulfillmentId}/status`,
      payload,
    );

    return response?.data ?? null;
  },

  // Customer: generate or regenerate pickup/delivery OTP.
  requestOtp: async (fulfillmentId) => {
    const response = await apiClient.post(
      `/fulfillments/my-fulfillments/${fulfillmentId}/otp`,
      {},
    );

    return response?.data ?? null;
  },

  // Staff: verify customer's six-digit OTP.
  verifyOtp: async (fulfillmentId, code) => {
    const response = await apiClient.post(
      `/fulfillments/staff/${fulfillmentId}/verify-otp`,
      { code },
    );

    return response?.data ?? null;
  },
};
