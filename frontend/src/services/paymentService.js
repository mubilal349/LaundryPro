import apiClient from "./api/apiClient";

export const paymentService = {
  createPayment: async (paymentData) => {
    const response = await apiClient.post("/payments", paymentData);
    return response?.data?.payment ?? null;
  },

  getMyPayments: async () => {
    const response = await apiClient.get("/payments/my-payments");
    return response?.data?.payments ?? [];
  },

  getMyPaymentById: async (paymentId) => {
    const response = await apiClient.get(`/payments/my-payments/${paymentId}`);
    return response?.data?.payment ?? null;
  },

  getAdminPayments: async (filters = {}) => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    });

    const query = params.toString();
    const endpoint = query ? `/payments/admin?${query}` : "/payments/admin";

    const response = await apiClient.get(endpoint);
    const result = response?.data ?? {};

    return {
      payments: result.payments ?? [],
      pagination: result.pagination ?? {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      },
    };
  },

  updatePaymentStatus: async (paymentId, updateData) => {
    const response = await apiClient.patch(
      `/payments/admin/${paymentId}/status`,
      updateData,
    );

    return {
      payment: response?.data?.payment ?? null,
      orderPaymentStatus: response?.data?.orderPaymentStatus ?? null,
    };
  },

  processPaymentRefund: async (paymentId, refundData) => {
    const response = await apiClient.post(
      `/payments/admin/${paymentId}/refunds`,
      refundData,
    );

    return {
      payment: response?.data?.payment ?? null,
      refund: response?.data?.refund ?? null,
      orderPaymentStatus: response?.data?.orderPaymentStatus ?? null,
      refundSummary: response?.data?.refundSummary ?? null,
    };
  },
};
