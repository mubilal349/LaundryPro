import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Filter,
  History,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  UserRound,
  X,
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
const PROGRESS_STATUSES = ["SCHEDULED", "ASSIGNED", "IN_TRANSIT", "COMPLETED"];

const normalizeStatus = (status) => String(status || "UNKNOWN").toUpperCase();

const isOtpVerified = (task) => {
  const verification = task?.verification;

  return Boolean(
    verification?.verifiedAt &&
    verification?.verifiedById &&
    task?.assignedStaffId &&
    verification.verifiedById === task.assignedStaffId,
  );
};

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

const formatDateOnly = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
};

const getPersonName = (person) => {
  if (!person) return "Unknown";

  const name = [person.firstName, person.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || person.name || person.email || "Unknown";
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

const getTaskAction = (status, task) => {
  if (status === "ASSIGNED") {
    return {
      label: "Start Task",
      nextStatus: "IN_TRANSIT",
      icon: Truck,
    };
  }

  if (status === "IN_TRANSIT" && isOtpVerified(task)) {
    return {
      label: "Complete Task",
      nextStatus: "COMPLETED",
      icon: CheckCircle2,
    };
  }

  return null;
};

const getProgressIndex = (status) => PROGRESS_STATUSES.indexOf(status);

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

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <span className="break-words text-sm font-medium text-slate-800 dark:text-slate-200 sm:text-right">
        {value || "Not available"}
      </span>
    </div>
  );
}

function TaskProgress({ status }) {
  const currentIndex = getProgressIndex(status);

  if (["FAILED", "CANCELLED"].includes(status)) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
        <div className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-400">
          <XCircle size={17} />
          Task {status.toLowerCase()}
        </div>
        <p className="mt-1 text-xs text-red-600 dark:text-red-400/80">
          This task is closed and cannot be progressed further.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
        Task Progress
      </h3>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {PROGRESS_STATUSES.map((step, index) => {
          const complete = currentIndex >= index;
          const active = currentIndex === index;

          return (
            <div key={step} className="min-w-0 text-center">
              <div
                className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                  complete
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                }`}
              >
                {complete ? <CheckCircle2 size={15} /> : index + 1}
              </div>
              <p
                className={`mt-2 text-[10px] font-semibold leading-tight sm:text-xs ${
                  active
                    ? "text-teal-700 dark:text-teal-400"
                    : complete
                      ? "text-slate-700 dark:text-slate-300"
                      : "text-slate-400 dark:text-slate-500"
                }`}
              >
                {step.replaceAll("_", " ")}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        This progress indicator reflects the task's current status. It is not a
        timestamped status-change history.
      </p>
    </div>
  );
}

function AssignmentHistory({ assignments = [] }) {
  if (!assignments.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        No assignment history is available for this task.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {assignments.map((assignment) => {
        const staffName = getPersonName(assignment.staff);
        const assignedByName = getPersonName(assignment.assignedBy);
        const active = !assignment.endedAt;

        return (
          <div
            key={assignment.id}
            className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {staffName}
              </p>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  active
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {active ? "Current assignment" : "Previous assignment"}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              <DetailRow
                label="Assigned by"
                value={
                  assignment.assignedBy
                    ? assignedByName
                    : "Administrator not recorded"
                }
              />
              <DetailRow
                label="Assigned on"
                value={formatDate(assignment.assignedAt)}
              />
              {assignment.endedAt && (
                <DetailRow
                  label="Assignment ended"
                  value={formatDate(assignment.endedAt)}
                />
              )}
              {assignment.reason && (
                <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Assignment reason
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                    {assignment.reason}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OtpVerificationPanel({ task, onVerify, verifying }) {
  const [code, setCode] = useState("");

  const verified = isOtpVerified(task);
  const status = normalizeStatus(task.status);
  const canVerify = ["ASSIGNED", "IN_TRANSIT"].includes(status);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedCode = code.trim();

    if (!/^\d{6}$/.test(normalizedCode)) {
      toast.error("Enter the customer's six-digit OTP.");
      return;
    }

    const success = await onVerify(task.id, normalizedCode);

    if (success) {
      setCode("");
    }
  };

  if (verified) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
        <div className="flex items-start gap-3">
          <ShieldCheck
            size={22}
            className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
              Customer OTP verified
            </p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-700 dark:text-emerald-400">
              This verification is saved successfully and is associated with the
              currently assigned staff member.
            </p>
            {task.verification?.verifiedAt && (
              <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Verified on: {formatDate(task.verification.verifiedAt)}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!canVerify) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
          <ShieldAlert size={19} />
          OTP verification unavailable
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          OTP verification is available after the task has been assigned or
          started.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
          <LockKeyhole size={20} />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Customer OTP verification
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Ask the customer for the six-digit code displayed in their order
            details. Verify it before completing this task.
          </p>
        </div>
      </div>

      <label
        htmlFor={`fulfillment-otp-${task.id}`}
        className="mt-4 block text-xs font-semibold text-slate-700 dark:text-slate-300"
      >
        Enter six-digit OTP
      </label>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <KeyRound
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            id={`fulfillment-otp-${task.id}`}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="000000"
            disabled={verifying}
            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-3 text-center text-lg font-bold tracking-[0.4em] text-slate-900 outline-none transition placeholder:tracking-[0.3em] placeholder:text-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={verifying || code.length !== 6}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {verifying ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <ShieldCheck size={16} />
          )}
          {verifying ? "Verifying..." : "Verify OTP"}
        </button>
      </div>

      <p className="mt-3 text-xs text-amber-800 dark:text-amber-400">
        The code expires after 10 minutes. After five incorrect attempts, the
        customer must request a new code.
      </p>
    </form>
  );
}

function TaskDetailsModal({ task, onClose, onVerify, verifyingTaskId }) {
  if (!task) return null;

  const status = normalizeStatus(task.status);
  const order = task.order || {};
  const customer = order.customer || {};
  const isPickup = String(task.type || "").toUpperCase() === "PICKUP";
  const address = task.address || order.address;
  const assignedStaff = task.assignedStaff;
  const assignments = Array.isArray(task.assignmentHistory)
    ? task.assignmentHistory
    : [];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-details-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {isPickup ? "Pickup task" : "Delivery task"}
            </p>
            <h2
              id="task-details-title"
              className="mt-1 break-all text-lg font-extrabold text-slate-900 dark:text-white"
            >
              {order.orderNumber || "Order details"}
            </h2>
            <div className="mt-2">
              <StatusBadge status={status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <TaskProgress status={status} />

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <ShieldCheck
                size={17}
                className="text-teal-600 dark:text-teal-400"
              />
              Fulfillment security
            </h3>
            <OtpVerificationPanel
              task={task}
              onVerify={onVerify}
              verifying={verifyingTaskId === task.id}
            />
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <ClipboardList
                size={17}
                className="text-teal-600 dark:text-teal-400"
              />
              Order information
            </h3>
            <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <DetailRow label="Order number" value={order.orderNumber} />
              <DetailRow
                label="Order status"
                value={order.status?.replaceAll("_", " ")}
              />
              <DetailRow
                label="Payment status"
                value={order.paymentStatus?.replaceAll("_", " ")}
              />
              <DetailRow
                label="Order total"
                value={
                  order.total !== null && order.total !== undefined
                    ? `PKR ${Number(order.total).toLocaleString("en-PK")}`
                    : "Not available"
                }
              />
            </div>
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <UserRound
                size={17}
                className="text-teal-600 dark:text-teal-400"
              />
              Customer information
            </h3>
            <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <DetailRow label="Customer" value={getCustomerName(customer)} />
              <DetailRow label="Email" value={customer.email} />
              <DetailRow
                label="Phone"
                value={
                  customer.phone ||
                  customer.phoneNumber ||
                  "Phone number not included in task response"
                }
              />
            </div>
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <MapPin size={17} className="text-teal-600 dark:text-teal-400" />
              {isPickup ? "Pickup address" : "Delivery address"}
            </h3>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {getAddressText(address)}
              </p>
            </div>
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <CalendarDays
                size={17}
                className="text-teal-600 dark:text-teal-400"
              />
              Schedule and task details
            </h3>
            <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <DetailRow
                label="Task type"
                value={isPickup ? "Pickup" : "Delivery"}
              />
              <DetailRow
                label="Scheduled for"
                value={formatDate(task.scheduledAt)}
              />
              <DetailRow
                label="Created on"
                value={formatDate(task.createdAt)}
              />
              <DetailRow
                label="Last updated"
                value={formatDate(task.updatedAt)}
              />
              <DetailRow
                label="Completed on"
                value={
                  task.completedAt
                    ? formatDate(task.completedAt)
                    : "Not completed"
                }
              />
              <DetailRow label="Task ID" value={task.id} />
            </div>
            {task.notes && (
              <div className="mt-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Task notes
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {task.notes}
                </p>
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <UserRound
                size={17}
                className="text-teal-600 dark:text-teal-400"
              />
              Current staff assignment
            </h3>
            <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <DetailRow
                label="Assigned staff"
                value={
                  assignedStaff
                    ? getPersonName(assignedStaff)
                    : "No current staff assigned"
                }
              />
              <DetailRow label="Staff email" value={assignedStaff?.email} />
            </div>
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <History size={17} className="text-teal-600 dark:text-teal-400" />
              Assignment history
            </h3>
            <AssignmentHistory assignments={assignments} />
          </section>
        </div>

        <div className="sticky bottom-0 border-t border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Close details
          </button>
        </div>
      </section>
    </div>
  );
}

function TaskCard({ task, updating, onUpdate, onViewDetails }) {
  const status = normalizeStatus(task.status);

  const order = task.order || {};
  const customer = order.customer;
  const address = task.address || order.address;
  const phone = customer?.phone || customer?.phoneNumber;
  const isPickup = String(task.type || "").toUpperCase() === "PICKUP";

  const verified = isOtpVerified(task);
  const needsOtp = status === "IN_TRANSIT" && !verified;

  // Do not expose the completion action until OTP verification succeeds.
  const action = needsOtp ? null : getTaskAction(status, task);
  const ActionIcon = action?.icon;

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

      {status === "IN_TRANSIT" && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-xl border p-3 ${
            verified
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
              : "border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20"
          }`}
        >
          {verified ? (
            <ShieldCheck
              size={17}
              className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
            />
          ) : (
            <LockKeyhole
              size={17}
              className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400"
            />
          )}
          <div>
            <p
              className={`text-xs font-bold ${
                verified
                  ? "text-emerald-800 dark:text-emerald-300"
                  : "text-amber-800 dark:text-amber-300"
              }`}
            >
              {verified ? "Customer OTP verified" : "Completion locked"}
            </p>
            <p
              className={`mt-1 text-xs ${
                verified
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-amber-700 dark:text-amber-400"
              }`}
            >
              {verified
                ? "You can now complete this task."
                : "Verify the customer's six-digit OTP from task details before completing."}
            </p>
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <span className="text-xs text-slate-400 dark:text-slate-500">
          Task ID: {task.id ? task.id.slice(0, 8) : "Unavailable"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(task)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-800 dark:hover:bg-teal-900/20 dark:hover:text-teal-400"
          >
            <ClipboardList size={15} />
            {needsOtp ? "Verify Customer OTP" : "View Details"}
          </button>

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
          ) : needsOtp ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              <LockKeyhole size={14} />
              OTP required
            </span>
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
  const [verifyingTaskId, setVerifyingTaskId] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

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

  useEffect(() => {
    if (!selectedTask) return;

    const updatedTask = tasks.find((task) => task.id === selectedTask.id);

    if (updatedTask) {
      setSelectedTask(updatedTask);
    } else {
      setSelectedTask(null);
    }
  }, [tasks, selectedTask?.id]);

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

  const handleVerifyOtp = async (fulfillmentId, code) => {
    if (!fulfillmentId || verifyingTaskId) return false;

    try {
      setVerifyingTaskId(fulfillmentId);

      await fulfillmentService.verifyOtp(fulfillmentId, code);

      toast.success("Customer OTP verified successfully.");

      await fetchTasks();

      return true;
    } catch (requestError) {
      toast.error(requestError.message || "Unable to verify customer OTP.");
      return false;
    } finally {
      setVerifyingTaskId(null);
    }
  };

  const handleStatusUpdate = async (task, action) => {
    if (!task.id || updatingTaskId) return;

    if (action.nextStatus === "COMPLETED" && !isOtpVerified(task)) {
      toast.error("Verify the customer's OTP before completing this task.");
      return;
    }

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
                  onViewDetails={setSelectedTask}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <TaskDetailsModal
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onVerify={handleVerifyOtp}
        verifyingTaskId={verifyingTaskId}
      />
    </DashboardLayout>
  );
}
