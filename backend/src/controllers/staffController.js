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
