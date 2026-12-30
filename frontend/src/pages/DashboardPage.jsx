import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  RefreshCw,
  AlertCircle,
  ClipboardList,
  CalendarDays,
  Clock3,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Truck,
  Activity,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardLayout from "../components/dashboard/DashboardLayout";
import WelcomeSection from "../components/dashboard/WelcomeSection";
import DashboardStats from "../components/dashboard/DashboardStats";
import RecentOrders from "../components/dashboard/RecentOrders";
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

const getTaskDate = (task) => {
  const value = task.scheduledAt || task.scheduledPickupAt || task.createdAt;
  return value ? new Date(value) : null;
};

const formatTaskDate = (task) => {
  const date = getTaskDate(task);

  if (!date || Number.isNaN(date.getTime())) return "Not scheduled";

  return date.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const getTaskType = (task) => {
  const value = String(
    task.type || task.fulfillmentType || task.fulfillment?.type || "",
  ).toUpperCase();

  if (value.includes("PICKUP")) return "Pickup";
  if (value.includes("DELIVERY")) return "Delivery";

  return "Assignment";
};

const getCustomerName = (task) =>
  task.order?.customer?.name ||
  task.order?.customerName ||
  task.order?.user?.name ||
  task.customer?.name ||
  "Customer";

const getOrderNumber = (task) =>
  task.order?.orderNumber || task.order?.id || "Order";

const getTaskAddress = (task) => {
  const address = task.address || task.order?.address;

  if (!address) return "Address not available";

  return (
    [address.addressLine1, address.addressLine2, address.city]
      .filter(Boolean)
      .join(", ") || "Address not available"
  );
};

const getStatusStyle = (status) => {
  const normalized = String(status || "").toUpperCase();

  if (normalized === "COMPLETED") {
    return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400";
  }

  if (normalized === "FAILED" || normalized === "CANCELLED") {
    return "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400";
  }

  if (normalized === "IN_TRANSIT") {
    return "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400";
  }

  if (normalized === "ASSIGNED") {
    return "bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400";
  }

  return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
};

function StaffOverview({ tasks, statistics, orderStatusCounts, loading }) {
  const todayTasks = useMemo(() => {
    const today = new Date();

    return tasks
      .filter((task) => {
        const date = getTaskDate(task);
        if (!date || Number.isNaN(date.getTime())) return false;

        return (
          date.getDate() === today.getDate() &&
          date.getMonth() === today.getMonth() &&
          date.getFullYear() === today.getFullYear()
        );
      })
      .sort((a, b) => {
        return (
          (getTaskDate(a)?.getTime() || 0) - (getTaskDate(b)?.getTime() || 0)
        );
      });
  }, [tasks]);

  const recentActivity = useMemo(() => {
    return [...tasks]
      .sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return dateB - dateA;
      })
      .slice(0, 4);
  }, [tasks]);

  const progressStatuses = [
    {
      label: "Scheduled",
      value: orderStatusCounts.SCHEDULED || 0,
      color: "bg-amber-500",
    },
    {
      label: "Assigned",
      value: orderStatusCounts.ASSIGNED || 0,
      color: "bg-teal-500",
    },
    {
      label: "In Transit",
      value: orderStatusCounts.IN_TRANSIT || 0,
      color: "bg-blue-500",
    },
    {
      label: "Completed",
      value: orderStatusCounts.COMPLETED || 0,
      color: "bg-emerald-500",
    },
    {
      label: "Failed / Cancelled",
      value:
        (orderStatusCounts.FAILED || 0) + (orderStatusCounts.CANCELLED || 0),
      color: "bg-red-500",
    },
  ];

  const progressTotal = statistics?.totalTasks || 0;
  const completedPercentage =
    progressTotal > 0
      ? Math.round(((statistics?.completedTasks || 0) / progressTotal) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Staff workspace header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border-[28px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-teal-400/10 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-100">
              <Activity size={14} />
              Staff Workspace
            </div>

            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Your Work Overview
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-teal-100/90">
              Monitor your assignments, track your progress, and stay on top of
              today's pickup and delivery schedule.
            </p>
          </div>

          <Link
            to="/staff/tasks"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-teal-800 shadow-sm transition hover:bg-teal-50"
          >
            <ClipboardList size={17} />
            My Assigned Tasks
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* Today's schedule and progress */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <CalendarDays
                  size={19}
                  className="text-teal-600 dark:text-teal-400"
                />
                Today's Schedule
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Your assignments scheduled for today
              </p>
            </div>

            <span className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 dark:bg-teal-950/40 dark:text-teal-400">
              {todayTasks.length} Tasks
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : todayTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center dark:border-slate-700">
              <CalendarDays size={30} className="mb-3 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No tasks scheduled for today
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Your upcoming assignments will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayTasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-slate-100 p-4 transition hover:border-teal-200 dark:border-slate-800 dark:hover:border-teal-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400">
                        {getTaskType(task) === "Delivery" ? (
                          <Truck size={19} />
                        ) : (
                          <CalendarDays size={19} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {getOrderNumber(task)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {getCustomerName(task)} · {getTaskType(task)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${getStatusStyle(task.status)}`}
                    >
                      {String(task.status || "UNKNOWN").replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 size={13} />
                      {formatTaskDate(task)}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} />
                      <span className="max-w-[230px] truncate">
                        {getTaskAddress(task)}
                      </span>
                    </span>
                  </div>
                </div>
              ))}

              {todayTasks.length > 4 && (
                <Link
                  to="/staff/tasks"
                  className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 py-3 text-sm font-semibold text-teal-700 transition hover:bg-teal-50 dark:bg-slate-800 dark:text-teal-400 dark:hover:bg-slate-700"
                >
                  View all {todayTasks.length} today's tasks
                  <ArrowRight size={15} />
                </Link>
              )}
            </div>
          )}
        </section>

        {/* Task progress */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <div className="mb-5">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Activity
                size={19}
                className="text-teal-600 dark:text-teal-400"
              />
              Task Progress
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Breakdown of your assigned tasks
            </p>
          </div>

          {loading ? (
            <div className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ) : progressTotal === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center">
              <ClipboardList size={30} className="mb-3 text-slate-400" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                No task progress available
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Assigned work will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-6 flex items-center gap-4">
                <div
                  className="grid h-20 w-20 shrink-0 place-items-center rounded-full"
                  style={{
                    background: `conic-gradient(#0d9488 ${completedPercentage}%, #e2e8f0 ${completedPercentage}% 100%)`,
                  }}
                >
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-white dark:bg-slate-900">
                    <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {completedPercentage}%
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Completion Rate
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {statistics?.completedTasks || 0} of {progressTotal} tasks
                    completed
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {progressStatuses.map((item) => {
                  const percentage =
                    progressTotal > 0 ? (item.value / progressTotal) * 100 : 0;

                  return (
                    <div key={item.label}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${item.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Recent activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <CheckCircle2
                size={19}
                className="text-teal-600 dark:text-teal-400"
              />
              Recent Activity
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Your latest task assignments and updates
            </p>
          </div>

          <Link
            to="/staff/tasks"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 dark:text-teal-400"
          >
            View all tasks
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            ))}
          </div>
        ) : recentActivity.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center dark:border-slate-700">
            <Activity size={27} className="mx-auto mb-2 text-slate-400" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              No recent activity
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentActivity.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <ClipboardList size={17} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {getOrderNumber(task)} · {getTaskType(task)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {getCustomerName(task)}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${getStatusStyle(task.status)}`}
                >
                  {String(task.status || "UNKNOWN").replaceAll("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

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
          <StaffOverview
            tasks={staffTasks}
            statistics={statistics}
            orderStatusCounts={orderStatusCounts}
            loading={loading}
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
