import { staffService } from "../services/staffService.js";

export const getStaffProfile = async (req, res) => {
  const profile = await staffService.getProfile(req.user.id);

  if (!profile) {
    return res.status(404).json({
      success: false,
      message: "Staff profile not found.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Staff profile retrieved successfully.",
    data: {
      profile,
    },
  });
};

export const getStaffPerformance = async (req, res) => {
  const performance = await staffService.getPerformance(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Staff performance retrieved successfully.",
    data: {
      performance,
    },
  });
};

// ADMIN: Overall staff and fulfillment statistics
export const getAdminStaffOverview = async (req, res) => {
  const overview = await staffService.getAdminOverview();

  return res.status(200).json({
    success: true,
    message: "Staff overview retrieved successfully.",
    data: {
      overview,
    },
  });
};

// ADMIN: Paginated and searchable staff directory
export const getAdminStaff = async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(req.query.limit, 10) || 10),
  );

  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";

  const result = await staffService.getAdminStaff({
    page,
    limit,
    search,
  });

  return res.status(200).json({
    success: true,
    message: "Staff directory retrieved successfully.",
    data: result,
  });
};

// ADMIN: Individual staff performance
export const getAdminStaffPerformance = async (req, res) => {
  const performance = await staffService.getAdminStaffPerformance(
    req.params.staffId,
  );

  if (!performance) {
    return res.status(404).json({
      success: false,
      message: "Staff member not found.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Staff performance retrieved successfully.",
    data: {
      performance,
    },
  });
};

// ADMIN: Current workload across active staff members
export const getAdminWorkload = async (req, res) => {
  const workload = await staffService.getAdminWorkload();

  return res.status(200).json({
    success: true,
    message: "Staff workload retrieved successfully.",
    data: {
      workload,
    },
  });
};
