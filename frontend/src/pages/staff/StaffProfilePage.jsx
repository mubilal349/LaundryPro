import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Mail,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { staffService } from "../../services/staffService";

const STATUS_CONFIG = {
  SCHEDULED: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  ASSIGNED:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  IN_TRANSIT:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  COMPLETED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED:
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

const CARD =
  "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";
const MUTED = "text-slate-500 dark:text-slate-400";

const formatDate = (date, withTime = false) => {
  const parsed = new Date(date);

  if (!date || Number.isNaN(parsed.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime && { hour: "numeric", minute: "2-digit" }),
  }).format(parsed);
};

const formatStatus = (status) =>
  String(status || "Unknown")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
        STATUS_CONFIG[status] || STATUS_CONFIG.CANCELLED
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function SummaryCard({ title, value, description, icon: Icon, color }) {
  return (
    <article className={`${CARD} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-semibold ${MUTED}`}>{title}</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {Number(value ?? 0).toLocaleString("en")}
          </p>
          <p className={`mt-1 text-xs ${MUTED}`}>{description}</p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </article>
  );
}

function CardTitle({ icon: Icon, children }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
      <Icon size={17} className="text-teal-600 dark:text-teal-400" />
      {children}
    </h2>
  );
}

function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
      <Icon size={16} className="mt-0.5 shrink-0 text-teal-600" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </p>
        <p className={`mt-1 break-all text-sm ${MUTED}`}>
          {value || "Not available"}
        </p>
      </div>
    </div>
  );
}

export default function StaffProfilePage() {
  const [profile, setProfile] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchStaffData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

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
      if (isRefresh) toast.error(message);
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
    Math.max(0, Number(summary.completionRate) || 0),
  );

  const stats = [
    [
      "Total Tasks",
      summary.totalTasks,
      "All assigned tasks",
      ClipboardList,
      "bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400",
    ],
    [
      "Active Tasks",
      summary.activeTasks,
      "Awaiting completion",
      Clock3,
      "bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    ],
    [
      "Completed",
      summary.completedTasks,
      "Successfully completed",
      CheckCircle2,
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
    ],
    [
      "Failed",
      summary.failedTasks,
      "Marked as failed",
      XCircle,
      "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400",
    ],
  ];

  return (
    <DashboardLayout>
      <div className="space-y-7">
        {/* Page heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <UserRound
                size={23}
                className="text-teal-600 dark:text-teal-400"
              />
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                My Profile & Performance
              </h1>
            </div>
            <p className={`mt-2 text-sm ${MUTED}`}>
              View your account information and work performance.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchStaffData(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Unable to load your profile</p>
              <p className="mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => fetchStaffData()}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className={`${CARD} h-48 animate-pulse`} />
            ))}
          </div>
        ) : !profile ? null : (
          <>
            {/* Profile */}
            <section className={`${CARD} p-5 sm:p-6`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  {profile.imageUrl ? (
                    <img
                      src={profile.imageUrl}
                      alt={fullName}
                      className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
                      <UserRound size={30} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {fullName}
                    </h2>
                    <p className={`mt-1 text-xs ${MUTED}`}>
                      LaundryPro Staff Member
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${
                    profile.isActive
                      ? STATUS_CONFIG.COMPLETED
                      : STATUS_CONFIG.FAILED
                  }`}
                >
                  {profile.isActive ? "Active Account" : "Inactive Account"}
                </span>
              </div>

              <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-3">
                <InfoTile
                  icon={Mail}
                  label="Email Address"
                  value={profile.email}
                />
                <InfoTile
                  icon={ShieldCheck}
                  label="Account Role"
                  value={formatStatus(profile.role || "STAFF")}
                />
                <InfoTile
                  icon={CalendarDays}
                  label="Member Since"
                  value={formatDate(profile.createdAt)}
                />
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {stats.map(([title, value, description, icon, color]) => (
                <SummaryCard
                  key={title}
                  {...{ title, value, description, icon, color }}
                />
              ))}
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              {/* Completion rate */}
              <section className={`${CARD} p-4 sm:p-5`}>
                <CardTitle icon={Activity}>Task Completion Rate</CardTitle>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {completionRate.toFixed(1)}%
                </p>
                <div
                  role="progressbar"
                  aria-label="Task completion rate"
                  aria-valuenow={Math.round(completionRate)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-500"
                    style={{ width: `${completionRate}%` }}
                  />
                </div>
                <p className={`mt-3 text-xs ${MUTED}`}>
                  {summary.completedTasks ?? 0} of {summary.totalTasks ?? 0}{" "}
                  tasks completed
                </p>
              </section>

              {/* Breakdown */}
              <section className={`${CARD} p-4 sm:p-5`}>
                <CardTitle icon={Package}>Task Breakdown</CardTitle>
                <div className="grid gap-3 sm:grid-cols-2">
                  <InfoTile
                    icon={Package}
                    label="Completed Pickups"
                    value={String(summary.completedPickups ?? 0)}
                  />
                  <InfoTile
                    icon={Truck}
                    label="Completed Deliveries"
                    value={String(summary.completedDeliveries ?? 0)}
                  />
                </div>
              </section>
            </div>

            {/* Recent activity */}
            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Recent Task Activity
                </h2>
                <span className={`text-xs ${MUTED}`}>
                  Latest assigned tasks
                </span>
              </div>

              {recentTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
                  <ClipboardList
                    size={34}
                    className="mx-auto text-slate-400 dark:text-slate-500"
                  />
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    No task activity yet
                  </h3>
                  <p className={`mt-2 text-sm ${MUTED}`}>
                    Your assigned tasks will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {recentTasks.map((task) => {
                    const isPickup = task.type === "PICKUP";
                    const Icon = isPickup ? Package : Truck;
                    const address = task.address || task.order?.address;

                    return (
                      <article
                        key={task.id}
                        className={`${CARD} p-5 transition-shadow hover:shadow-md`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
                              <Icon size={21} />
                            </div>
                            <div className="min-w-0">
                              <h3 className="break-all text-sm font-bold text-slate-900 dark:text-white">
                                {task.order?.orderNumber || "Order"}
                              </h3>
                              <p className={`mt-1 text-xs ${MUTED}`}>
                                {formatStatus(task.type)} ·{" "}
                                {formatDate(
                                  task.completedAt || task.scheduledAt,
                                  true,
                                )}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={task.status} />
                        </div>
                        <p
                          className={`mt-4 flex items-start gap-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 ${MUTED}`}
                        >
                          <MapPin
                            size={16}
                            className="mt-0.5 shrink-0 text-teal-600"
                          />
                          {[address?.addressLine1, address?.city]
                            .filter(Boolean)
                            .join(", ") || "Address unavailable"}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
