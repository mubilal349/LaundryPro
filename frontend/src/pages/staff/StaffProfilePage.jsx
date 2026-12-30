import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Award,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ClipboardList,
  LoaderCircle,
  Mail,
  MapPin,
  PackageCheck,
  RefreshCw,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { staffService } from "../../services/staffService";

const STATUS_STYLES = {
  SCHEDULED: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  ASSIGNED:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400",
  IN_TRANSIT:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  COMPLETED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  CANCELLED: "bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400",
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "Not scheduled";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not scheduled";
  }

  return parsedDate.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatStatus = (status) => {
  if (!status) return "Unknown";

  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const StatCard = ({ title, value, description, icon: Icon, iconClass }) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {title}
        </p>

        <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
          {value}
        </p>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>

      <div className={`rounded-xl p-3 ${iconClass}`}>
        <Icon size={20} />
      </div>
    </div>
  </div>
);

const SectionHeading = ({ title, description, icon: Icon }) => (
  <div className="mb-5 flex items-center gap-3">
    <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
      <Icon size={20} />
    </div>

    <div>
      <h2 className="font-semibold text-gray-900 dark:text-white">{title}</h2>

      <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
    </div>
  </div>
);

const StaffProfilePage = () => {
  const [profile, setProfile] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchStaffData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [profileData, performanceData] = await Promise.all([
        staffService.getProfile(),
        staffService.getPerformance(),
      ]);

      setProfile(profileData);
      setPerformance(performanceData);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to load staff information.";

      setError(message);

      if (isRefresh) {
        toast.error(message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStaffData();
  }, [fetchStaffData]);

  const summary = performance?.summary ?? {};
  const recentTasks = performance?.recentTasks ?? [];

  const fullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    "Staff Member";

  const completionRate = Math.min(
    100,
    Math.max(0, Number(summary.completionRate ?? 0)),
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <LoaderCircle
              className="mx-auto animate-spin text-indigo-600"
              size={36}
            />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Loading your profile and performance...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error && !profile) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900/50 dark:bg-gray-900">
          <XCircle className="mx-auto text-red-500" size={40} />

          <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
            Unable to load your profile
          </h2>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {error}
          </p>

          <button
            onClick={() => fetchStaffData()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-8">
        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              My Profile & Performance
            </h1>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              View your account information and work performance.
            </p>
          </div>

          <button
            onClick={() => fetchStaffData(true)}
            disabled={refreshing}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Profile card */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="h-28 bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600" />

          <div className="px-5 pb-6 sm:px-7">
            <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                {profile?.imageUrl ? (
                  <img
                    src={profile.imageUrl}
                    alt={fullName}
                    className="h-24 w-24 rounded-2xl border-4 border-white bg-white object-cover shadow-md dark:border-gray-900"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-indigo-100 text-indigo-700 shadow-md dark:border-gray-900 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <UserRound size={42} />
                  </div>
                )}

                <div className="pb-1">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {fullName}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    LaundryPro Staff Member
                  </p>
                </div>
              </div>

              <span
                className={`mb-1 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  profile?.isActive
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    profile?.isActive ? "bg-emerald-500" : "bg-red-500"
                  }`}
                />
                {profile?.isActive ? "Active Account" : "Inactive Account"}
              </span>
            </div>

            <div className="mt-7 grid gap-5 border-t border-gray-100 pt-6 dark:border-gray-800 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-3">
                <Mail size={19} className="mt-0.5 text-gray-400" />
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Email Address
                  </p>
                  <p className="mt-1 break-all text-sm font-medium text-gray-800 dark:text-gray-200">
                    {profile?.email || "Not available"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Award size={19} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Account Role
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-200">
                    {profile?.role || "STAFF"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays size={19} className="mt-0.5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Member Since
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-200">
                    {formatDate(profile?.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Performance statistics */}
        <section>
          <SectionHeading
            title="Performance Overview"
            description="Your assigned task statistics and progress."
            icon={Activity}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Assigned"
              value={summary.totalTasks ?? 0}
              description="All assigned tasks"
              icon={ClipboardList}
              iconClass="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
            />

            <StatCard
              title="Completed Tasks"
              value={summary.completedTasks ?? 0}
              description="Successfully completed"
              icon={CheckCircle2}
              iconClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
            />

            <StatCard
              title="Active Tasks"
              value={summary.activeTasks ?? 0}
              description="Currently in progress"
              icon={Clock3}
              iconClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
            />

            <StatCard
              title="Failed Tasks"
              value={summary.failedTasks ?? 0}
              description="Tasks marked as failed"
              icon={XCircle}
              iconClass="bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
            />
          </div>
        </section>

        {/* Completion progress */}
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Task Completion Rate
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Completed tasks compared with all assigned tasks.
              </p>
            </div>

            <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
              {completionRate.toFixed(1)}%
            </p>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>

          <div className="mt-3 flex justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>{summary.completedTasks ?? 0} completed</span>
            <span>{summary.totalTasks ?? 0} total tasks</span>
          </div>
        </section>

        {/* Pickup and delivery summary */}
        <section>
          <SectionHeading
            title="Task Breakdown"
            description="Your completed pickups and deliveries."
            icon={PackageCheck}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              title="Completed Pickups"
              value={summary.completedPickups ?? 0}
              description="Successfully collected orders"
              icon={MapPin}
              iconClass="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400"
            />

            <StatCard
              title="Completed Deliveries"
              value={summary.completedDeliveries ?? 0}
              description="Successfully delivered orders"
              icon={Truck}
              iconClass="bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400"
            />
          </div>
        </section>

        {/* Recent activity */}
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <SectionHeading
            title="Recent Task Activity"
            description="Your latest assigned fulfillment tasks."
            icon={Activity}
          />

          {recentTasks.length === 0 ? (
            <div className="py-10 text-center">
              <ClipboardList
                className="mx-auto text-gray-300 dark:text-gray-700"
                size={42}
              />

              <p className="mt-3 font-medium text-gray-700 dark:text-gray-300">
                No task activity yet
              </p>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Your assigned tasks will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                      {task.type === "PICKUP" ? (
                        <MapPin size={19} />
                      ) : (
                        <Truck size={19} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {task.order?.orderNumber || "Order"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {formatStatus(task.type)} •{" "}
                        {task.address?.addressLine1 || "Address unavailable"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {task.address?.city ? `${task.address.city} • ` : ""}
                        {formatDateTime(task.completedAt || task.scheduledAt)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      STATUS_STYLES[task.status] ||
                      "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                    }`}
                  >
                    {formatStatus(task.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5">
          <p className="text-sm text-indigo-800 dark:text-indigo-300">
            <strong>Keep up the good work!</strong> Your performance statistics
            update as your assigned tasks are completed.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StaffProfilePage;
