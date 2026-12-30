import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Filter,
  LoaderCircle,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { fulfillmentService } from "../../services/fulfillmentService";

const STATUS_CONFIG = {
  SCHEDULED: {
    label: "Scheduled",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  ASSIGNED: {
    label: "Assigned",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  IN_TRANSIT: {
    label: "In Transit",
    className:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  },
  COMPLETED: {
    label: "Completed",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  FAILED: {
    label: "Failed",
    className: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
  CANCELLED: {
    label: "Cancelled",
    className:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  },
};

const CLOSED_STATUSES = ["COMPLETED", "FAILED", "CANCELLED"];

const normalizeStatus = (status) => String(status || "UNKNOWN").toUpperCase();

const formatDate = (date) => {
  if (!date) return "Schedule unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Schedule unavailable";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
};

const getCustomerName = (customer) => {
  if (!customer) return "Customer";

  const name = [customer.firstName, customer.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || customer.email || "Customer";
};

const getAddressText = (address) => {
  if (!address) return "Address unavailable";

  return (
    [
      address.label,
      address.addressLine1,
      address.addressLine2,
      address.addressLine,
      address.street,
      address.city,
      address.state,
      address.postalCode,
    ]
      .filter(Boolean)
      .join(", ") || "Address unavailable"
  );
};

const getTaskAction = (status) => {
  if (status === "ASSIGNED") {
    return {
      label: "Start Task",
      nextStatus: "IN_TRANSIT",
      icon: Truck,
    };
  }

  if (status === "IN_TRANSIT") {
    return {
      label: "Complete Task",
      nextStatus: "COMPLETED",
      icon: CheckCircle2,
    };
  }

  return null;
};

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status.replaceAll("_", " "),
    className:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function SummaryCard({ title, value, description, icon: Icon, color }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {value.toLocaleString("en")}
          </p>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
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

function TaskCard({ task, updating, onUpdate }) {
  const status = normalizeStatus(task.status);
  const action = getTaskAction(status);
  const ActionIcon = action?.icon;

  const order = task.order || {};
  const customer = order.customer;
  const address = task.address || order.address;
  const phone = customer?.phone || customer?.phoneNumber;

  const isPickup = String(task.type || "").toUpperCase() === "PICKUP";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
            {isPickup ? <Package size={21} /> : <Truck size={21} />}
          </div>

          <div className="min-w-0">
            <h3 className="break-all text-sm font-bold text-slate-900 dark:text-white">
              {order.orderNumber || "Order"}
            </h3>

            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <UserRound size={13} />
              <span>{getCustomerName(customer)}</span>
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {isPickup ? <Package size={12} /> : <Truck size={12} />}
                {isPickup ? "Pickup" : "Delivery"}
              </span>

              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <CalendarDays size={13} />
                {formatDate(task.scheduledAt)}
              </span>
            </div>
          </div>
        </div>

        <StatusBadge status={status} />
      </div>

      <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <MapPin size={16} className="mt-0.5 shrink-0 text-teal-600" />

          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isPickup ? "Pickup Address" : "Delivery Address"}
            </p>

            <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {getAddressText(address)}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Phone size={15} className="mt-0.5 shrink-0 text-teal-600" />

          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Customer Contact
            </p>

            <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
              {phone || "Phone number unavailable"}
            </p>
          </div>
        </div>
      </div>

      {task.notes && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Task Notes
          </p>

          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {task.notes}
          </p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <span className="text-xs text-slate-400 dark:text-slate-500">
          Task ID: {task.id ? task.id.slice(0, 8) : "Unavailable"}
        </span>

        {action ? (
          <button
            type="button"
            onClick={() => onUpdate(task, action)}
            disabled={updating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {updating ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <ActionIcon size={16} />
            )}

            {updating ? "Updating..." : action.label}
          </button>
        ) : CLOSED_STATUSES.includes(status) ? (
          <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={15} />
            Task closed
          </span>
        ) : (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            No action available
          </span>
        )}
      </div>
    </article>
  );
}

export default function AssignedTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const fetchTasks = useCallback(async (showToast = false) => {
    try {
      if (showToast) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fulfillmentService.getMyTasks();
      setTasks(Array.isArray(response) ? response : []);

      if (showToast) {
        toast.success("Assigned tasks refreshed.");
      }
    } catch (requestError) {
      const message =
        requestError.message || "Unable to load your assigned tasks.";

      setError(message);

      if (showToast) {
        toast.error(message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const statistics = useMemo(() => {
    const statuses = tasks.map((task) => normalizeStatus(task.status));

    return {
      total: tasks.length,
      active: statuses.filter((status) => !CLOSED_STATUSES.includes(status))
        .length,
      completed: statuses.filter((status) => status === "COMPLETED").length,
      failed: statuses.filter((status) =>
        ["FAILED", "CANCELLED"].includes(status),
      ).length,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...tasks]
      .filter((task) => {
        const order = task.order || {};
        const customer = order.customer || {};

        const customerName = getCustomerName(customer);
        const orderNumber = order.orderNumber || "";
        const type = String(task.type || "").toUpperCase();
        const status = normalizeStatus(task.status);

        const matchesSearch =
          !query ||
          orderNumber.toLowerCase().includes(query) ||
          customerName.toLowerCase().includes(query) ||
          String(customer.email || "")
            .toLowerCase()
            .includes(query) ||
          String(customer.phone || customer.phoneNumber || "").includes(query);

        const matchesStatus = statusFilter === "ALL" || status === statusFilter;

        const matchesType = typeFilter === "ALL" || type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) => {
        const dateA = new Date(a.scheduledAt || a.createdAt || 0).getTime();
        const dateB = new Date(b.scheduledAt || b.createdAt || 0).getTime();

        return dateA - dateB;
      });
  }, [tasks, search, statusFilter, typeFilter]);

  const handleStatusUpdate = async (task, action) => {
    if (!task.id || updatingTaskId) return;

    try {
      setUpdatingTaskId(task.id);

      await fulfillmentService.updateMyTaskStatus(task.id, {
        status: action.nextStatus,
      });

      toast.success(
        `Task updated to ${action.nextStatus.replaceAll("_", " ")}.`,
      );

      await fetchTasks();
    } catch (requestError) {
      toast.error(requestError.message || "Unable to update task.");
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setTypeFilter("ALL");
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList
                className="text-teal-600 dark:text-teal-400"
                size={23}
              />
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                My Assigned Tasks
              </h1>
            </div>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Manage your assigned pickups and deliveries, and keep task
              progress up to date.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchTasks(true)}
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
              <p className="font-semibold">Unable to load assigned tasks</p>
              <p className="mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => fetchTasks()}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <SummaryCard
            title="Total Tasks"
            value={loading ? 0 : statistics.total}
            description="All assigned tasks"
            icon={ClipboardList}
            color="bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400"
          />
          <SummaryCard
            title="Active Tasks"
            value={loading ? 0 : statistics.active}
            description="Awaiting completion"
            icon={Clock3}
            color="bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
          />
          <SummaryCard
            title="Completed"
            value={loading ? 0 : statistics.completed}
            description="Successfully completed"
            icon={CheckCircle2}
            color="bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
          />
          <SummaryCard
            title="Failed / Cancelled"
            value={loading ? 0 : statistics.failed}
            description="Closed unsuccessful tasks"
            icon={XCircle}
            color="bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400"
          />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <Filter size={17} className="text-teal-600 dark:text-teal-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Find Tasks
            </h2>
          </div>

          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_170px]">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order, customer, email or phone..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="ALL">All statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="COMPLETED">Completed</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="ALL">All task types</option>
              <option value="PICKUP">Pickup</option>
              <option value="DELIVERY">Delivery</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredTasks.length} of {tasks.length} assigned tasks
            </p>

            {(search || statusFilter !== "ALL" || typeFilter !== "ALL") && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
              >
                <XCircle size={14} />
                Clear filters
              </button>
            )}
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Assigned Task List
            </h2>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              Earliest scheduled first
            </span>
          </div>

          {loading ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
              <ClipboardList
                size={34}
                className="mx-auto text-slate-400 dark:text-slate-500"
              />

              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                {tasks.length === 0
                  ? "No tasks assigned yet"
                  : "No matching tasks found"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                {tasks.length === 0
                  ? "Your assigned pickup and delivery tasks will appear here when an administrator assigns them."
                  : "Try changing your search or filters to find the task you need."}
              </p>

              {tasks.length > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 text-sm font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredTasks.map((task, index) => (
                <TaskCard
                  key={task.id || index}
                  task={task}
                  updating={updatingTaskId === task.id}
                  onUpdate={handleStatusUpdate}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
