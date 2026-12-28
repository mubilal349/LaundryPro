import apiClient from "./api/apiClient";

export const customerService = {
  getMyProfile: async () => {
    const response = await apiClient.get("/customers/me");

    return response?.data?.user ?? null;
  },

  updateMyProfile: async (profileData) => {
    const response = await apiClient.patch("/customers/me", profileData);

    return response?.data?.user ?? null;
  },

  getMyAddresses: async () => {
    const response = await apiClient.get("/customers/me/addresses");

    return response?.data?.addresses ?? [];
  },

  createAddress: async (addressData) => {
    const response = await apiClient.post(
      "/customers/me/addresses",
      addressData,
    );

    return response?.data?.address ?? null;
  },

  updateAddress: async (addressId, addressData) => {
    const response = await apiClient.patch(
      `/customers/me/addresses/${addressId}`,
      addressData,
    );

    return response?.data?.address ?? null;
  },

  deleteAddress: async (addressId) => {
    return apiClient.delete(`/customers/me/addresses/${addressId}`);
  },

  setDefaultAddress: async (addressId) => {
    const response = await apiClient.patch(
      `/customers/me/addresses/${addressId}/default`,
      {},
    );

    return response?.data?.address ?? null;
  },
};
