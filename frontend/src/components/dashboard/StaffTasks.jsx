import { useState } from "react";
import toast from "react-hot-toast";
import {
  ClipboardList,
  CalendarDays,
  UserRound,
  Package,
  Truck,
  MapPin,
  Phone,
  ArrowRight,
  Clock3,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { fulfillmentService } from "../../services/fulfillmentService";

const STATUS_CONFIG = {
  SCHEDULED: {
    label: "Scheduled",
    style: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    color: "#3B82F6",
  },
  ASSIGNED: {
    label: "Assigned",
    style:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    color: "#F59E0B",
  },
  IN_TRANSIT: {
    label: "In Transit",
    style:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
    color: "#6366F1",
  },
  COMPLETED: {
    label: "Completed",
    style:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    color: "#10B981",
  },
  DELIVERED: {
    label: "Delivered",
    style:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    color: "#059669",
  },
  FAILED: {
    label: "Failed",
    style: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    color: "#EF4444",
  },
  CANCELLED: {
    label: "Cancelled",
    style: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    color: "#DC2626",
  },
  UNKNOWN: {
    label: "Unknown",
    style: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    color: "#64748B",
  },
};

const CLOSED_STATUSES = ["COMPLETED", "DELIVERED", "FAILED", "CANCELLED"];

const formatStatus = (status) => {
  const normalized = String(status || "UNKNOWN").toUpperCase();

  return (
    STATUS_CONFIG[normalized]?.label ||
    normalized
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
};

const formatDate = (date) => {
  if (!date) return "Schedule unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Schedule unavailable";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsedDate);
};

const getCustomerName = (customer) => {
  if (!customer) return "Customer";

  const name = [customer.firstName, customer.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || customer.email || "Customer";
};

const getNextAction = (status) => {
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

function TaskStatusOverview({ counts, total }) {
  const entries = Object.entries(counts)
    .map(([status, count]) => {
      const normalized = String(status).toUpperCase();

      return {
        status: normalized,
        count: Number(count) || 0,
        config: STATUS_CONFIG[normalized] || STATUS_CONFIG.UNKNOWN,
      };
    })
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5 flex items-center gap-2">
        <ClipboardList size={19} className="text-teal-600 dark:text-teal-400" />

        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Task Status Overview
        </h3>
      </div>

      {total === 0 ? (
        <div className="py-8 text-center">
          <ClipboardList
            size={28}
            className="mx-auto text-slate-400 dark:text-slate-500"
          />

          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
            No task statistics available
          </p>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Status information will appear when tasks are assigned.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Assigned Tasks
            </p>

            <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
              {total.toLocaleString("en")}
            </p>
          </div>

          <div className="space-y-4">
            {entries.map((entry) => {
              const percentage = (entry.count / total) * 100;

              return (
                <div key={entry.status}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: entry.config.color }}
                      />

                      <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                        {entry.config.label}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {entry.count}
                      </span>

                      <span className="w-12 text-right text-xs text-slate-500 dark:text-slate-400">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: entry.config.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function TaskCard({ task, onStatusUpdate, updating }) {
  const status = String(task.status || "UNKNOWN").toUpperCase();
  const statusConfig = STATUS_CONFIG[status] || STATUS_CONFIG.UNKNOWN;

  const order = task.order || {};
  const customer = order.customer;
  const isPickup = task.type === "PICKUP";

  const action = getNextAction(status);
  const ActionIcon = action?.icon;

  const address = task.address || order.address;
  const customerPhone = customer?.phone || customer?.phoneNumber;

  return (
    <article className="border-b border-slate-100 py-5 last:border-0 dark:border-slate-800">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
            {isPickup ? <Package size={21} /> : <Truck size={21} />}
          </div>

          <div className="min-w-0">
            <p className="break-all text-sm font-bold text-slate-900 dark:text-white">
              {order.orderNumber || "Order"}
            </p>

            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <UserRound size={13} />
              <span className="truncate">{getCustomerName(customer)}</span>
            </div>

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

        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusConfig.style}`}
          >
            {formatStatus(status)}
          </span>

          {task.id && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Task ID: {task.id.slice(0, 8)}
            </span>
          )}
        </div>
      </div>

      {address && (
        <div className="mt-4 flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
          <MapPin size={15} className="mt-0.5 shrink-0 text-teal-600" />
          <span>
            {[address.label, address.addressLine, address.street, address.city]
              .filter(Boolean)
              .join(", ") || "Address information available"}
          </span>
        </div>
      )}

      {customerPhone && (
        <div className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Phone size={14} className="text-teal-600" />
          {customerPhone}
        </div>
      )}

      {task.notes && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Task Notes
          </p>

          <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {task.notes}
          </p>
        </div>
      )}

      {action && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => onStatusUpdate(task)}
            disabled={updating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {updating ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <ActionIcon size={16} />
            )}

            {updating ? "Updating..." : action.label}

            {!updating && <ArrowRight size={15} />}
          </button>
        </div>
      )}

      {CLOSED_STATUSES.includes(status) && (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 size={15} />
          This task is closed.
        </div>
      )}
    </article>
  );
}

export default function StaffTasks({
  tasks = [],
  orderStatusCounts = {},
  loading = false,
  onTaskUpdated,
}) {
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const handleStatusUpdate = async (task) => {
    const status = String(task.status || "").toUpperCase();
    const action = getNextAction(status);

    if (!action || !task.id) return;

    try {
      setUpdatingTaskId(task.id);

      await fulfillmentService.updateMyTaskStatus(task.id, {
        status: action.nextStatus,
      });

      toast.success(`Task updated to ${formatStatus(action.nextStatus)}.`);

      if (onTaskUpdated) {
        await onTaskUpdated();
      }
    } catch (error) {
      toast.error(error.message || "Unable to update this task.");
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const recentTasks = [...tasks]
    .sort((a, b) => {
      const dateA = new Date(a.scheduledAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.scheduledAt || b.createdAt || 0).getTime();

      return dateA - dateB;
    })
    .slice(0, 5);

  const totalTasks = Object.values(orderStatusCounts).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0,
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-6 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            My Assigned Tasks
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review your assigned pickups, deliveries, and task progress.
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          <ClipboardList size={20} />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Latest Activity
            </h3>

            <span className="text-xs text-slate-400 dark:text-slate-500">
              {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
            </span>
          </div>

          {loading ? (
            <div className="space-y-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex animate-pulse items-center gap-4"
                >
                  <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-700" />
                  <div className="flex-1">
                    <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-700" />
                    <div className="mt-2 h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ClipboardList
                size={30}
                className="text-slate-400 dark:text-slate-500"
              />

              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                No tasks assigned yet
              </h3>

              <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Your assigned pickup and delivery tasks will appear here.
              </p>
            </div>
          ) : (
            <div>
              {recentTasks.map((task, index) => (
                <TaskCard
                  key={task.id || index}
                  task={task}
                  onStatusUpdate={handleStatusUpdate}
                  updating={updatingTaskId === task.id}
                />
              ))}
            </div>
          )}

          {!loading && tasks.length > 5 && (
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              Showing the 5 earliest scheduled tasks out of {tasks.length}{" "}
              assigned tasks.
            </div>
          )}
        </div>

        <div className="min-w-0 lg:border-l lg:border-slate-100 lg:pl-6 dark:lg:border-slate-800">
          <TaskStatusOverview counts={orderStatusCounts} total={totalTasks} />
        </div>
      </div>
    </section>
  );
}
