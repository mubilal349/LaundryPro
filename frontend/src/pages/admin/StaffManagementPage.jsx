import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  Activity,
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  LoaderCircle,
  Mail,
  RefreshCw,
  Search,
  Truck,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { staffService } from "../../services/staffService";

const STATUS_STYLES = {
  SCHEDULED: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  ASSIGNED:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  IN_TRANSIT:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  COMPLETED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED:
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

const formatStatus = (status) => {
  if (!status) return "Unknown";

  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "N/A";

  return parsed.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const getFullName = (member) =>
  [member?.firstName, member?.lastName].filter(Boolean).join(" ") ||
  "Staff Member";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500";

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function StaffAvatar({ member, size = "normal" }) {
  const [imageFailed, setImageFailed] = useState(false);

  const dimensions = size === "large" ? "h-16 w-16" : "h-11 w-11";

  if (member?.imageUrl && !imageFailed) {
    return (
      <img
        src={member.imageUrl}
        alt={getFullName(member)}
        onError={() => setImageFailed(true)}
        className={`${dimensions} shrink-0 rounded-xl object-cover`}
      />
    );
  }

  return (
    <div
      className={`flex ${dimensions} shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400`}
    >
      <UserRound size={size === "large" ? 30 : 20} />
    </div>
  );
}

function OverviewMetric({ label, value, description }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {value ?? 0}
      </p>

      {description && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
    </div>
  );
}

function PerformanceStat({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
        <Icon size={16} />
        <span className="text-xs font-medium">{label}</span>
      </div>

      <p className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
        {value ?? 0}
      </p>
    </div>
  );
}

/* -----------------------------------------
   Staff performance modal
----------------------------------------- */

function StaffPerformanceModal({ staffId, onClose }) {
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPerformance = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await staffService.getAdminStaffPerformance(staffId);

      setPerformance(result);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err.message ||
        "Unable to load staff performance.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [staffId]);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEscape);

    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const staff = performance?.staff;
  const summary = performance?.summary ?? {};
  const recentTasks = performance?.recentTasks ?? [];

  const completionRate = Math.min(
    100,
    Math.max(0, Number(summary.completionRate ?? 0)),
  );

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-performance-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Staff Management
            </p>

            <h2
              id="staff-performance-title"
              className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white"
            >
              Staff Performance
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Individual activity and fulfillment statistics.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close performance details"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center">
              <LoaderCircle size={34} className="animate-spin text-teal-600" />

              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Loading performance details...
              </p>
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <XCircle size={38} className="mx-auto text-red-500" />

              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {error}
              </p>

              <button
                type="button"
                onClick={fetchPerformance}
                className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                Try Again
              </button>
            </div>
          ) : !staff ? (
            <div className="py-12 text-center">
              <UserRound size={36} className="mx-auto text-slate-400" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Staff information is unavailable.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Staff profile */}

              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60 sm:flex-row sm:items-center">
                <StaffAvatar member={staff} size="large" />

                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {getFullName(staff)}
                  </h3>

                  <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-500 dark:text-slate-400">
                    <Mail size={15} />
                    {staff.email || "Email unavailable"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Joined {formatDate(staff.createdAt)}
                  </p>
                </div>

                <StatusBadge active={staff.isActive} />
              </div>

              {/* Performance statistics */}

              <section>
                <h3 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                  Performance Statistics
                </h3>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <PerformanceStat
                    label="Total Tasks"
                    value={summary.totalTasks}
                    icon={ClipboardList}
                  />

                  <PerformanceStat
                    label="Completed"
                    value={summary.completedTasks}
                    icon={CheckCircle2}
                  />

                  <PerformanceStat
                    label="Active"
                    value={summary.activeTasks}
                    icon={Clock3}
                  />

                  <PerformanceStat
                    label="Failed"
                    value={summary.failedTasks}
                    icon={XCircle}
                  />

                  <PerformanceStat
                    label="Cancelled"
                    value={summary.cancelledTasks}
                    icon={Activity}
                  />

                  <PerformanceStat
                    label="Completion Rate"
                    value={`${completionRate.toFixed(1)}%`}
                    icon={Award}
                  />
                </div>
              </section>

              {/* Fulfillment breakdown */}

              <section>
                <h3 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                  Fulfillment Breakdown
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <PerformanceStat
                    label="Completed Pickups"
                    value={summary.completedPickups}
                    icon={ClipboardList}
                  />

                  <PerformanceStat
                    label="Completed Deliveries"
                    value={summary.completedDeliveries}
                    icon={Truck}
                  />
                </div>
              </section>

              {/* Completion progress */}

              <section>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Completion Progress
                  </h3>

                  <span className="text-sm font-extrabold text-teal-700 dark:text-teal-400">
                    {completionRate.toFixed(1)}%
                  </span>
                </div>

                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-500"
                    style={{ width: `${completionRate}%` }}
                  />
                </div>
              </section>

              {/* Recent tasks */}

              <section>
                <h3 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                  Recent Task Activity
                </h3>

                {recentTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center dark:border-slate-700">
                    <ClipboardList
                      className="mx-auto text-slate-400"
                      size={30}
                    />

                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      No assigned tasks found.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {task.order?.orderNumber || "Order"}
                          </p>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {formatStatus(task.type)} Â·{" "}
                            {formatDateTime(
                              task.completedAt || task.scheduledAt,
                            )}
                          </p>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {task.address?.addressLine1 ||
                              "Address unavailable"}
                            {task.address?.city ? `, ${task.address.city}` : ""}
                          </p>
                        </div>

                        <span
                          className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                            STATUS_STYLES[task.status] ||
                            "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {formatStatus(task.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* -----------------------------------------
   Staff management page
----------------------------------------- */

export default function StaffManagementPage() {
  const [overview, setOverview] = useState(null);
  const [staff, setStaff] = useState([]);
  const [workload, setWorkload] = useState(null);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchData = useCallback(
    async (pageNumber = 1, searchTerm = search, isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const [overviewData, staffData] = await Promise.all([
          staffService.getAdminOverview(),
          staffService.getAdminStaff({
            page: pageNumber,
            limit: 10,
            search: searchTerm,
          }),
        ]);

        setOverview(overviewData);
        setStaff(staffData.staff);
        setPagination(staffData.pagination);

        // Workload is supplementary: keep the staff directory usable if this
        // endpoint temporarily fails.
        try {
          const workloadData = await staffService.getAdminWorkload();
          setWorkload(workloadData);
        } catch (workloadError) {
          setWorkload(null);
          console.error("Unable to load staff workload:", workloadError);
          if (isRefresh) {
            toast.error(
              "Staff data refreshed, but workload could not be loaded.",
            );
          }
        }
      } catch (err) {
        const message =
          err?.response?.data?.message ||
          err.message ||
          "Unable to load staff management data.";

        setError(message);

        if (isRefresh) toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search],
  );

  useEffect(() => {
    fetchData(1, search);
  }, [fetchData, search]);

  const handleSearch = (event) => {
    event.preventDefault();

    const nextSearch = searchInput.trim();

    if (nextSearch === search) {
      fetchData(1, nextSearch);
      return;
    }

    setSearch(nextSearch);
  };

  const handlePageChange = (nextPage) => {
    if (
      nextPage < 1 ||
      nextPage > pagination.totalPages ||
      nextPage === pagination.page
    ) {
      return;
    }

    fetchData(nextPage, search);
  };

  const handleRefresh = () => {
    fetchData(pagination.page, search, true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-7 pb-8">
        {/* Page heading */}

        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-teal-700 dark:text-teal-400">
              <Users size={17} />
              Administration
            </div>

            <div className="mt-2 flex items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Staff Management
              </h1>
            </div>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Manage your team, review staff accounts, and monitor individual
              performance from one place.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-400"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </section>

        {/* Initial loading */}

        {loading && !overview ? (
          <div className="flex min-h-64 flex-col items-center justify-center">
            <LoaderCircle size={32} className="animate-spin text-teal-600" />

            <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
              Loading staff management...
            </p>
          </div>
        ) : error && !overview ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/20">
            <XCircle size={36} className="mx-auto text-red-500" />

            <p className="mt-3 text-sm text-red-700 dark:text-red-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() => fetchData(1, search)}
              className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Compact team overview */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
                  <Activity size={19} />
                </div>

                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Team Overview
                  </h2>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    A quick summary of your workforce and task activity.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-4">
                <OverviewMetric
                  label="Total Staff"
                  value={overview?.totalStaff}
                  description="Registered members"
                />

                <OverviewMetric
                  label="Active Staff"
                  value={overview?.activeStaff}
                  description="Active accounts"
                />

                <OverviewMetric
                  label="Completed Tasks"
                  value={overview?.completedTasks}
                  description="Successfully completed"
                />

                <OverviewMetric
                  label="Completion Rate"
                  value={`${Number(overview?.completionRate ?? 0).toFixed(1)}%`}
                  description={`${overview?.totalTasks ?? 0} assigned tasks`}
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Additional activity
                </span>

                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>
                    <strong className="text-slate-900 dark:text-white">
                      {overview?.inactiveStaff ?? 0}
                    </strong>{" "}
                    Inactive staff
                  </span>

                  <span>
                    <strong className="text-slate-900 dark:text-white">
                      {overview?.activeTasks ?? 0}
                    </strong>{" "}
                    Active tasks
                  </span>

                  <span>
                    <strong className="text-slate-900 dark:text-white">
                      {overview?.failedTasks ?? 0}
                    </strong>{" "}
                    Failed tasks
                  </span>

                  <span>
                    <strong className="text-slate-900 dark:text-white">
                      {overview?.cancelledTasks ?? 0}
                    </strong>{" "}
                    Cancelled tasks
                  </span>
                </div>
              </div>
            </section>

            {/* Staff workload overview */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                    <ClipboardList size={19} />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Staff Workload
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Monitor active assignments and identify team members who
                      need support.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Active staff only
                </span>
              </div>

              {workload ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Active staff
                      </p>
                      <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                        {workload.summary?.totalStaff ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Active tasks
                      </p>
                      <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                        {workload.summary?.totalActiveTasks ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Unassigned tasks
                      </p>
                      <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                        {workload.summary?.unassignedTasks ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Heavy workload
                      </p>
                      <p className="mt-2 text-2xl font-extrabold text-red-600 dark:text-red-400">
                        {workload.summary?.heavyWorkload ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 dark:bg-emerald-900/20">
                      <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        Light workload
                      </span>
                      <span className="text-lg font-extrabold text-emerald-800 dark:text-emerald-300">
                        {workload.summary?.lightWorkload ?? 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 dark:bg-amber-900/20">
                      <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                        Moderate workload
                      </span>
                      <span className="text-lg font-extrabold text-amber-800 dark:text-amber-300">
                        {workload.summary?.moderateWorkload ?? 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 dark:bg-red-900/20">
                      <span className="text-xs font-bold text-red-800 dark:text-red-300">
                        Heavy workload
                      </span>
                      <span className="text-lg font-extrabold text-red-800 dark:text-red-300">
                        {workload.summary?.heavyWorkload ?? 0}
                      </span>
                    </div>
                  </div>

                  {workload.staff?.length > 0 ? (
                    <div className="mt-5 space-y-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Workload by staff member
                      </h3>
                      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                        {workload.staff.map((member) => {
                          const counts = member.workload ?? {};
                          const level = counts.workloadLevel ?? "LIGHT";
                          const levelStyles = {
                            LIGHT:
                              "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
                            MODERATE:
                              "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                            HEAVY:
                              "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
                          };
                          const activeCount = counts.activeTasks ?? 0;
                          const progressWidth = Math.min(
                            100,
                            (activeCount / 6) * 100,
                          );

                          return (
                            <div
                              key={member.id}
                              className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <StaffAvatar member={member} />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                      {getFullName(member)}
                                    </p>
                                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                      {member.email}
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${levelStyles[level] || levelStyles.LIGHT}`}
                                >
                                  {formatStatus(level)}
                                </span>
                              </div>

                              <div className="mt-4 flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">
                                  {activeCount} active tasks
                                </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                  {counts.pendingTasks ?? 0} pending ·{" "}
                                  {counts.inProgressTasks ?? 0} in progress
                                </span>
                              </div>
                              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  className={`h-full rounded-full transition-all ${level === "HEAVY" ? "bg-red-500" : level === "MODERATE" ? "bg-amber-500" : "bg-emerald-500"}`}
                                  style={{ width: `${progressWidth}%` }}
                                />
                              </div>
                              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                                <span>
                                  {counts.completedTasks ?? 0} completed
                                </span>
                                <span>{counts.failedTasks ?? 0} failed</span>
                                <span>
                                  {counts.cancelledTasks ?? 0} cancelled
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-xl border border-dashed border-slate-300 py-8 text-center dark:border-slate-700">
                      <Users size={27} className="mx-auto text-slate-400" />
                      <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        No active staff members to display
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Active staff workload will appear here when available.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                  <AlertCircle
                    size={18}
                    className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                  />
                  <div>
                    <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                      Workload data unavailable
                    </p>
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                      The staff directory is still available. Use Refresh to try
                      loading workload data again.
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Staff directory */}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col gap-4 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Users
                      size={18}
                      className="text-teal-700 dark:text-teal-400"
                    />

                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Staff Directory
                    </h2>
                  </div>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Manage staff records and access individual performance.{" "}
                    {pagination.total} registered members.
                  </p>
                </div>

                <form
                  onSubmit={handleSearch}
                  className="flex w-full gap-2 sm:max-w-sm"
                >
                  <div className="relative min-w-0 flex-1">
                    <Search
                      size={17}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="search"
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                      placeholder="Search name or email..."
                      className={`${inputClass} pl-10`}
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-teal-600 px-4 text-sm font-bold text-white transition hover:bg-teal-700"
                  >
                    Search
                  </button>
                </form>
              </div>

              {error && (
                <div className="border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500 dark:text-slate-400">
                  <LoaderCircle
                    size={25}
                    className="animate-spin text-teal-600"
                  />
                  Loading staff directory...
                </div>
              ) : staff.length === 0 ? (
                <div className="px-5 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
                    <Users size={27} />
                  </div>

                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    No staff members found
                  </h3>

                  <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    Try changing your search term to find another staff member.
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left">
                      <thead>
                        <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                          <th className="px-5 py-4 font-bold">Staff Member</th>

                          <th className="px-5 py-4 font-bold">
                            Account Status
                          </th>

                          <th className="px-5 py-4 font-bold">
                            Assigned Tasks
                          </th>

                          <th className="px-5 py-4 font-bold">Joined</th>

                          <th className="px-5 py-4 text-right font-bold">
                            Action
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {staff.map((member) => (
                          <tr
                            key={member.id}
                            className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <StaffAvatar member={member} />

                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                                    {getFullName(member)}
                                  </p>

                                  <p className="mt-1 max-w-52 truncate text-xs text-slate-500 dark:text-slate-400">
                                    {member.email}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge active={member.isActive} />
                            </td>

                            <td className="px-5 py-4">
                              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                {member.totalTasks ?? 0}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                              {formatDate(member.createdAt)}
                            </td>

                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedStaffId(member.id)}
                                className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-900/20 dark:text-teal-400 dark:hover:bg-teal-900/40"
                              >
                                <Activity size={15} />
                                Performance
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}

                  <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Page {pagination.page} of {pagination.totalPages}
                      {" Â· "}
                      {pagination.total} total staff members
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page <= 1}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <ChevronLeft size={15} />
                        Previous
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page >= pagination.totalPages}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Next
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </div>

      {selectedStaffId && (
        <StaffPerformanceModal
          staffId={selectedStaffId}
          onClose={() => setSelectedStaffId(null)}
        />
      )}
    </DashboardLayout>
  );
}
