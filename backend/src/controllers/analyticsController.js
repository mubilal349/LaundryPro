import { analyticsService } from "../services/analyticsService.js";

const validPeriods = ["week", "month", "year"];

export const getDashboardOverview = async (req, res) => {
  try {
    const overview = await analyticsService.getDashboardOverview();

    return res.status(200).json({
      success: true,
      message: "Dashboard overview retrieved successfully.",
      data: overview,
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard overview.",
    });
  }
};

export const getOrderStatistics = async (req, res) => {
  try {
    const statistics = await analyticsService.getOrderStatistics();

    return res.status(200).json({
      success: true,
      message: "Order statistics retrieved successfully.",
      data: statistics,
    });
  } catch (error) {
    console.error("Order statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve order statistics.",
    });
  }
};

export const getRevenueReport = async (req, res) => {
  try {
    const period = req.validated?.query?.period ?? req.query.period ?? "month";

    if (!validPeriods.includes(period)) {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Use week, month, or year.",
      });
    }

    const report = await analyticsService.getRevenueReport(period);

    return res.status(200).json({
      success: true,
      message: "Revenue report retrieved successfully.",
      data: report,
    });
  } catch (error) {
    console.error("Revenue report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve revenue report.",
    });
  }
};

export const getPopularServices = async (req, res) => {
  try {
    const services = await analyticsService.getPopularServices();

    return res.status(200).json({
      success: true,
      message: "Popular services retrieved successfully.",
      data: { services },
    });
  } catch (error) {
    console.error("Popular services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve popular services.",
    });
  }
};

export const getStaffPerformance = async (req, res) => {
  try {
    const staff = await analyticsService.getStaffPerformance();

    return res.status(200).json({
      success: true,
      message: "Staff performance retrieved successfully.",
      data: { staff },
    });
  } catch (error) {
    console.error("Staff performance error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve staff performance.",
    });
  }
};
