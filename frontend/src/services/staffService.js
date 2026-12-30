import apiClient from "./api/apiClient";

export const staffService = {
  // Staff personal profile
  getProfile: async () => {
    const response = await apiClient.get("/staff/profile");
    return response?.data?.profile ?? null;
  },

  // Staff personal performance
  getPerformance: async () => {
    const response = await apiClient.get("/staff/performance");

    return (
      response?.data?.performance ?? {
        summary: {},
        recentTasks: [],
      }
    );
  },

  // Admin overview
  getAdminOverview: async () => {
    const response = await apiClient.get("/staff/admin/overview");
    return response?.data?.overview ?? {};
  },

  // Admin staff directory
  getAdminStaff: async (filters = {}) => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    });

    const query = params.toString();

    const endpoint = query ? `/staff/admin?${query}` : "/staff/admin";

    const response = await apiClient.get(endpoint);

    return {
      staff: response?.data?.staff ?? [],
      pagination: response?.data?.pagination ?? {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      },
    };
  },

  // Admin individual staff performance
  getAdminStaffPerformance: async (staffId) => {
    const response = await apiClient.get(`/staff/admin/${staffId}/performance`);

    return response?.data?.performance ?? null;
  },

  // Admin staff workload
  getAdminWorkload: async () => {
    const response = await apiClient.get("/staff/admin/workload");

    return (
      response?.data?.workload ?? {
        staff: [],
        summary: {
          totalStaff: 0,
          totalActiveTasks: 0,
          lightWorkload: 0,
          moderateWorkload: 0,
          heavyWorkload: 0,
          unassignedTasks: 0,
        },
      }
    );
  },
};
