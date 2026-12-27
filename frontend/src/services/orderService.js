import apiClient from "./api/apiClient";

export const orderService = {
  getMyOrders: async () => {
    const response = await apiClient.get("/orders/my-orders");

    return response?.data?.orders ?? [];
  },

  createOrder: async (orderData) => {
    const response = await apiClient.post("/orders", orderData);

    return response?.data?.order ?? null;
  },

  getOrderById: async (orderId) => {
    const response = await apiClient.get(`/orders/my-orders/${orderId}`);

    return response?.data?.order ?? null;
  },

  cancelOrder: async (orderId) => {
    const response = await apiClient.patch(
      `/orders/my-orders/${orderId}/cancel`,
      {},
    );

    return response?.data?.order ?? null;
  },
};
