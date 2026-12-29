import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Truck,
  UserRound,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { fulfillmentService } from "../../services/fulfillmentService";

const PAGE_SIZE = 10;

const FULFILLMENT_STATUSES = [
  "SCHEDULED",
  "ASSIGNED",
  "IN_TRANSIT",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

const STATUS_TRANSITIONS = {
  SCHEDULED: ["CANCELLED"],
  ASSIGNED: ["IN_TRANSIT", "FAILED", "CANCELLED"],
  IN_TRANSIT: ["COMPLETED", "FAILED", "CANCELLED"],
  COMPLETED: [],
  FAILED: [],
  CANCELLED: [],
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200";

const formatLabel = (value = "") =>
  value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const formatDate = (value) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getStaffName = (staff) => {
  if (!staff) return "Not assigned";

  return (
    [staff.firstName, staff.lastName].filter(Boolean).join(" ") ||
    staff.email ||
    "Assigned staff"
  );
};

const getCustomerName = (customer) => {
  if (!customer) return "Customer";

  return (
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
    customer.email ||
    "Customer"
  );
};

function StatusBadge({ status }) {
  const styles = {
    SCHEDULED:
      "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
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

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
        styles[status] || styles.CANCELLED
      }`}
    >
      {formatLabel(status)}
    </span>
  );
}

function SummaryCard({ label, value, icon: Icon, tone }) {
  const tones = {
    teal: "bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    amber:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            tones[tone]
          }`}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
        {label}
      </span>
      {children}
    </label>
  );
}

function EmptyState() {
  return (
    <div className="px-5 py-14 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        <Truck size={23} />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
        No fulfillment records found
      </h3>

      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Pickup and delivery schedules will appear here.
      </p>
    </div>
  );
}

function CreateFulfillmentForm({ onCreated }) {
  const [form, setForm] = useState({
    orderId: "",
    type: "PICKUP",
    addressId: "",
    scheduledAt: "",
    notes: "",
  });

  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.orderId.trim()) {
      toast.error("Please enter an order ID.");
      return;
    }

    if (!form.scheduledAt) {
      toast.error("Please select a schedule.");
      return;
    }

    if (new Date(form.scheduledAt) <= new Date()) {
      toast.error("The schedule must be in the future.");
      return;
    }

    if (form.type === "DELIVERY" && !form.addressId.trim()) {
      toast.error("A customer address ID is required for delivery.");
      return;
    }

    setSaving(true);

    try {
      const fulfillment = await fulfillmentService.createFulfillment({
        orderId: form.orderId.trim(),
        type: form.type,
        ...(form.addressId.trim() ? { addressId: form.addressId.trim() } : {}),
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        notes: form.notes.trim(),
      });

      if (!fulfillment) {
        throw new Error("The fulfillment was not returned by the server.");
      }

      toast.success("Fulfillment scheduled successfully.");

      setForm({
        orderId: "",
        type: "PICKUP",
        addressId: "",
        scheduledAt: "",
        notes: "",
      });

      onCreated();
    } catch (error) {
      toast.error(error.message || "Unable to schedule fulfillment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          <CalendarDays size={19} />
        </div>

        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Schedule fulfillment
          </h2>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Create a pickup or delivery schedule for an existing order.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Order ID">
          <input
            name="orderId"
            value={form.orderId}
            onChange={handleChange}
            placeholder="Enter the existing order ID"
            className={inputClass}
            required
            disabled={saving}
          />
        </Field>

        <Field label="Fulfillment type">
          <select
            name="type"
            value={form.type}
            onChange={handleChange}
            className={inputClass}
            disabled={saving}
          >
            <option value="PICKUP">Pickup</option>
            <option value="DELIVERY">Delivery</option>
          </select>
        </Field>

        <Field label="Customer address ID">
          <input
            name="addressId"
            value={form.addressId}
            onChange={handleChange}
            placeholder={
              form.type === "DELIVERY"
                ? "Required for delivery"
                : "Optional for pickup"
            }
            className={inputClass}
            required={form.type === "DELIVERY"}
            disabled={saving}
          />
        </Field>

        <Field label="Scheduled date and time">
          <input
            type="datetime-local"
            name="scheduledAt"
            value={form.scheduledAt}
            onChange={handleChange}
            className={inputClass}
            required
            disabled={saving}
          />
        </Field>

        <div className="sm:col-span-2">
          <Field label="Notes (optional)">
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={2}
              maxLength={500}
              placeholder="Add pickup or delivery instructions..."
              className={inputClass}
              disabled={saving}
            />
          </Field>
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <CalendarDays size={16} />
            )}
            {saving ? "Scheduling..." : "Create schedule"}
          </button>
        </div>
      </form>
    </section>
  );
}

function FulfillmentCard({ fulfillment, onUpdated }) {
  const [staffId, setStaffId] = useState("");
  const [schedule, setSchedule] = useState("");
  const [notes, setNotes] = useState(fulfillment.notes || "");
  const [nextStatus, setNextStatus] = useState("");
  const [busy, setBusy] = useState("");

  const allowedStatuses = STATUS_TRANSITIONS[fulfillment.status] || [];

  const customer = fulfillment.order?.customer;
  const staff = fulfillment.assignedStaff;
  const address = fulfillment.address;

  const runAction = async (action, callback, successMessage) => {
    if (busy) return;

    setBusy(action);

    try {
      await callback();
      toast.success(successMessage);
      await onUpdated();
    } catch (error) {
      toast.error(error.message || "Unable to update fulfillment.");
    } finally {
      setBusy("");
    }
  };

  const handleAssign = () => {
    if (!staffId.trim()) {
      toast.error("Enter an active STAFF user ID.");
      return;
    }

    return runAction(
      "assign",
      () => fulfillmentService.assignStaff(fulfillment.id, staffId.trim()),
      "Staff assigned successfully.",
    );
  };

  const handleSchedule = () => {
    if (!schedule) {
      toast.error("Select a new schedule.");
      return;
    }

    if (new Date(schedule) <= new Date()) {
      toast.error("The new schedule must be in the future.");
      return;
    }

    return runAction(
      "schedule",
      () =>
        fulfillmentService.updateSchedule(fulfillment.id, {
          scheduledAt: new Date(schedule).toISOString(),
          notes: notes.trim(),
        }),
      "Schedule updated successfully.",
    );
  };

  const handleStatus = () => {
    if (!nextStatus) {
      toast.error("Select a status.");
      return;
    }

    return runAction(
      "status",
      () =>
        fulfillmentService.updateStatus(fulfillment.id, {
          status: nextStatus,
          notes: notes.trim(),
        }),
      "Fulfillment status updated.",
    );
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
            {fulfillment.type === "PICKUP" ? (
              <Package size={21} />
            ) : (
              <Truck size={21} />
            )}
          </div>

          <div className="min-w-0">
            <h3 className="break-all text-sm font-extrabold text-slate-900 dark:text-white">
              {fulfillment.order?.orderNumber || "Order fulfillment"}
            </h3>

            <p className="mt-1 break-all text-xs text-slate-400">
              Fulfillment ID: {fulfillment.id}
            </p>

            <p className="mt-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
              {formatLabel(fulfillment.type)}
            </p>
          </div>
        </div>

        <StatusBadge status={fulfillment.status} />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="flex gap-2.5">
          <UserRound size={17} className="mt-0.5 shrink-0 text-slate-400" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase text-slate-400">
              Customer
            </p>
            <p className="mt-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
              {getCustomerName(customer)}
            </p>
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {customer?.email || "No email available"}
            </p>
          </div>
        </div>

        <div className="flex gap-2.5">
          <Clock3 size={17} className="mt-0.5 shrink-0 text-slate-400" />
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-400">
              Scheduled
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
              {formatDate(fulfillment.scheduledAt)}
            </p>
          </div>
        </div>

        <div className="flex gap-2.5">
          <UserRound size={17} className="mt-0.5 shrink-0 text-slate-400" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase text-slate-400">
              Assigned staff
            </p>
            <p className="mt-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
              {getStaffName(staff)}
            </p>
            {staff?.email && (
              <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                {staff.email}
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-2.5">
          <MapPin size={17} className="mt-0.5 shrink-0 text-slate-400" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase text-slate-400">
              Address
            </p>
            <p className="mt-1 text-sm leading-5 text-slate-700 dark:text-slate-300">
              {address
                ? [address.addressLine1, address.addressLine2, address.city]
                    .filter(Boolean)
                    .join(", ") || "Address available"
                : "No address attached"}
            </p>
          </div>
        </div>
      </div>

      {fulfillment.notes && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <strong>Notes:</strong> {fulfillment.notes}
        </div>
      )}

      <div className="mt-5 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
        {["SCHEDULED", "ASSIGNED"].includes(fulfillment.status) && (
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label={staff ? "Reassign staff ID" : "Assign staff ID"}>
              <input
                value={staffId}
                onChange={(event) => setStaffId(event.target.value)}
                placeholder="Enter active STAFF user ID"
                className={inputClass}
                disabled={Boolean(busy)}
              />
            </Field>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleAssign}
                disabled={Boolean(busy)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 px-4 py-2.5 text-xs font-bold text-teal-700 transition hover:bg-teal-50 disabled:opacity-50 dark:border-teal-900 dark:text-teal-400 dark:hover:bg-teal-900/20 sm:w-auto"
              >
                {busy === "assign" ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <UserRound size={15} />
                )}
                Assign staff
              </button>
            </div>
          </div>
        )}

        {["SCHEDULED", "ASSIGNED"].includes(fulfillment.status) && (
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <Field label="New schedule">
              <input
                type="datetime-local"
                value={schedule}
                onChange={(event) => setSchedule(event.target.value)}
                className={inputClass}
                disabled={Boolean(busy)}
              />
            </Field>

            <Field label="Schedule notes">
              <input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className={inputClass}
                placeholder="Optional notes"
                disabled={Boolean(busy)}
              />
            </Field>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleSchedule}
                disabled={Boolean(busy)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:w-auto"
              >
                {busy === "schedule" ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <CalendarDays size={15} />
                )}
                Reschedule
              </button>
            </div>
          </div>
        )}

        {allowedStatuses.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <Field label="Update fulfillment status">
              <select
                value={nextStatus}
                onChange={(event) => setNextStatus(event.target.value)}
                className={inputClass}
                disabled={Boolean(busy)}
              >
                <option value="">Select next status</option>
                {allowedStatuses.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Status notes">
              <input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional update notes"
                className={inputClass}
                disabled={Boolean(busy)}
              />
            </Field>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleStatus}
                disabled={Boolean(busy) || !nextStatus}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-700 disabled:opacity-50 sm:w-auto"
              >
                {busy === "status" ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={15} />
                )}
                Update status
              </button>
            </div>
          </div>
        )}

        {allowedStatuses.length === 0 && (
          <p className="text-xs text-slate-400">
            This fulfillment has reached a final status.
          </p>
        )}
      </div>
    </article>
  );
}

export default function FulfillmentManagementPage() {
  const [fulfillments, setFulfillments] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const filters = useMemo(
    () => ({
      status,
      type,
      page,
      limit: PAGE_SIZE,
    }),
    [status, type, page],
  );

  const fetchFulfillments = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const result = await fulfillmentService.getAdminFulfillments(filters);

        setFulfillments(result.fulfillments);
        setPagination(result.pagination);
      } catch (requestError) {
        setError(requestError.message || "Unable to load fulfillment records.");

        if (!silent) setFulfillments([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    fetchFulfillments();
  }, [fetchFulfillments]);

  const filteredFulfillments = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return fulfillments;

    return fulfillments.filter((item) => {
      const values = [
        item.id,
        item.order?.orderNumber,
        item.order?.id,
        getCustomerName(item.order?.customer),
        item.order?.customer?.email,
        item.assignedStaff?.email,
        getStaffName(item.assignedStaff),
      ];

      return values.some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
      );
    });
  }, [fulfillments, search]);

  const total = Number(pagination.total || 0);
  const totalPages = Math.max(1, Number(pagination.totalPages || 1));

  const scheduledCount = fulfillments.filter(
    (item) => item.status === "SCHEDULED",
  ).length;

  const activeCount = fulfillments.filter((item) =>
    ["ASSIGNED", "IN_TRANSIT"].includes(item.status),
  ).length;

  const completedCount = fulfillments.filter(
    (item) => item.status === "COMPLETED",
  ).length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
              <Truck size={17} />
              Administration
            </div>

            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Fulfillment Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Schedule pickups and deliveries, assign staff, and monitor
              fulfillment progress.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchFulfillments({ silent: true })}
            disabled={refreshing || loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <SummaryCard
            label="All records"
            value={total.toLocaleString("en-PK")}
            icon={Package}
            tone="teal"
          />

          <SummaryCard
            label="Scheduled (current page)"
            value={scheduledCount}
            icon={CalendarDays}
            tone="blue"
          />

          <SummaryCard
            label="Active (current page)"
            value={activeCount}
            icon={Clock3}
            tone="amber"
          />

          <SummaryCard
            label="Completed (current page)"
            value={completedCount}
            icon={CheckCircle2}
            tone="teal"
          />
        </div>

        <CreateFulfillmentForm
          onCreated={() => fetchFulfillments({ silent: true })}
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Find fulfillment records
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Filter schedules by status or fulfillment type.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order, customer or staff..."
                className={`${inputClass} pl-10`}
              />
            </div>

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={inputClass}
              aria-label="Filter by fulfillment status"
            >
              <option value="">All statuses</option>
              {FULFILLMENT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>

            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              className={inputClass}
              aria-label="Filter by fulfillment type"
            >
              <option value="">All types</option>
              <option value="PICKUP">Pickup</option>
              <option value="DELIVERY">Delivery</option>
            </select>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                All fulfillment records
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {total.toLocaleString("en-PK")} total records
              </p>
            </div>

            <span className="text-xs text-slate-400">Scheduled date order</span>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-36 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : error ? (
            <div className="px-5 py-14 text-center">
              <AlertCircle size={25} className="mx-auto text-red-500" />
              <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                Unable to load fulfillments
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {error}
              </p>
              <button
                type="button"
                onClick={() => fetchFulfillments()}
                className="mt-5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                Try again
              </button>
            </div>
          ) : filteredFulfillments.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-4 p-4 sm:p-5">
              {filteredFulfillments.map((fulfillment) => (
                <FulfillmentCard
                  key={fulfillment.id}
                  fulfillment={fulfillment}
                  onUpdated={() => fetchFulfillments({ silent: true })}
                />
              ))}
            </div>
          )}

          {!loading && !error && fulfillments.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 dark:border-slate-800 sm:flex-row sm:px-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page || page} of {totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
