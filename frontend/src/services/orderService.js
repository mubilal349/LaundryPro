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

  getAdminOrders: async (filters = {}) => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    });

    const query = params.toString();
    const endpoint = query ? `/orders/admin?${query}` : "/orders/admin";

    const response = await apiClient.get(endpoint);

    return {
      orders: response?.data?.orders ?? [],
      pagination: response?.data?.pagination ?? {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      },
    };
  },

  updateOrderStatus: async (orderId, updateData) => {
    const response = await apiClient.patch(
      `/orders/admin/${orderId}/status`,
      updateData,
    );

    return response?.data?.order ?? null;
  },
};
