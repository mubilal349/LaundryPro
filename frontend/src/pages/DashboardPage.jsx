import { useCallback, useEffect, useState } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

import DashboardLayout from "../components/dashboard/DashboardLayout";
import WelcomeSection from "../components/dashboard/WelcomeSection";
import DashboardStats from "../components/dashboard/DashboardStats";
import RecentOrders from "../components/dashboard/RecentOrders";
import StaffTasks from "../components/dashboard/StaffTasks";
import AccountInformation from "../components/dashboard/AccountInformation";

import { useAppAuth } from "../context/AuthContext";
import { analyticsService } from "../services/analyticsService";
import { orderService } from "../services/orderService";
import { fulfillmentService } from "../services/fulfillmentService";

const ACTIVE_ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "PROCESSING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
];

const COMPLETED_TASK_STATUSES = ["COMPLETED", "DELIVERED"];

const CLOSED_TASK_STATUSES = [
  ...COMPLETED_TASK_STATUSES,
  "CANCELLED",
  "FAILED",
];

const calculateCustomerStatistics = (orders) => ({
  totalOrders: orders.length,
  activeOrders: orders.filter((order) =>
    ACTIVE_ORDER_STATUSES.includes(order.status),
  ).length,
  completedOrders: orders.filter((order) => order.status === "DELIVERED")
    .length,
  cancelledOrders: orders.filter((order) => order.status === "CANCELLED")
    .length,
});

const calculateCustomerOrderStatuses = (orders) =>
  orders.reduce((counts, order) => {
    const status = order.status || "UNKNOWN";
    counts[status] = (counts[status] || 0) + 1;
    return counts;
  }, {});

const calculateStaffStatistics = (tasks) => {
  const normalizedTasks = tasks.map((task) =>
    String(task.status || "UNKNOWN").toUpperCase(),
  );

  return {
    totalTasks: tasks.length,
    activeTasks: normalizedTasks.filter(
      (status) => !CLOSED_TASK_STATUSES.includes(status),
    ).length,
    completedTasks: normalizedTasks.filter((status) =>
      COMPLETED_TASK_STATUSES.includes(status),
    ).length,
    cancelledTasks: normalizedTasks.filter((status) =>
      ["CANCELLED", "FAILED"].includes(status),
    ).length,
  };
};

const calculateStaffTaskStatuses = (tasks) =>
  tasks.reduce((counts, task) => {
    const status = String(task.status || "UNKNOWN").toUpperCase();

    counts[status] = (counts[status] || 0) + 1;

    return counts;
  }, {});

export default function DashboardPage() {
  const { role } = useAppAuth();

  const isAdmin = role === "ADMIN";
  const isStaff = role === "STAFF";

  const [statistics, setStatistics] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [staffTasks, setStaffTasks] = useState([]);
  const [orderStatusCounts, setOrderStatusCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(
    async (showToast = false) => {
      try {
        setLoading(true);
        setError("");

        if (isAdmin) {
          const [overview, orderStatistics] = await Promise.all([
            analyticsService.getDashboardOverview(),
            analyticsService.getOrderStatistics(),
          ]);

          setStatistics(overview.statistics ?? null);

          setRecentOrders(
            Array.isArray(overview.recentOrders) ? overview.recentOrders : [],
          );

          setStaffTasks([]);
          setOrderStatusCounts(orderStatistics.ordersByStatus ?? {});
        } else if (isStaff) {
          const tasks = await fulfillmentService.getMyTasks();
          const assignedTasks = Array.isArray(tasks) ? tasks : [];

          setStaffTasks(assignedTasks);
          setStatistics(calculateStaffStatistics(assignedTasks));
          setOrderStatusCounts(calculateStaffTaskStatuses(assignedTasks));

          setRecentOrders([]);
        } else {
          const orders = await orderService.getMyOrders();
          const customerOrders = Array.isArray(orders) ? orders : [];

          setStatistics(calculateCustomerStatistics(customerOrders));
          setRecentOrders(customerOrders);
          setStaffTasks([]);

          setOrderStatusCounts(calculateCustomerOrderStatuses(customerOrders));
        }

        if (showToast) {
          toast.success("Dashboard refreshed successfully.");
        }
      } catch (requestError) {
        const message =
          requestError.message ||
          "Unable to load dashboard data. Please try again.";

        setError(message);

        if (showToast) {
          toast.error(message);
        }
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, isStaff],
  );

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const dashboardType = isAdmin ? "admin" : isStaff ? "staff" : "customer";

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <WelcomeSection />

          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            disabled={loading}
            className="mb-8 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-400"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />

              <div>
                <h3 className="text-sm font-bold text-red-800 dark:text-red-300">
                  Unable to load {dashboardType} dashboard
                </h3>

                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fetchDashboard(true)}
              disabled={loading}
              className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              Try again
            </button>
          </div>
        )}

        <DashboardStats statistics={statistics} loading={loading} role={role} />

        {isStaff ? (
          <StaffTasks
            tasks={staffTasks}
            orderStatusCounts={orderStatusCounts}
            loading={loading}
            onTaskUpdated={() => fetchDashboard()}
          />
        ) : (
          <RecentOrders
            orders={recentOrders}
            orderStatusCounts={orderStatusCounts}
            loading={loading}
            role={role}
          />
        )}

        <AccountInformation />
      </div>
    </DashboardLayout>
  );
}
