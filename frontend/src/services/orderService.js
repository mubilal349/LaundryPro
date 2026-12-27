import apiClient from "./api/apiClient";

export const orderService = {
  getMyOrders: async () => {
    const response = await apiClient.get("/orders/my-orders");
    return response?.data?.orders ?? [];
  },
};
