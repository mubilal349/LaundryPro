import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  FilterX,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { orderService } from "../../services/orderService";

const PAGE_SIZE = 10;

const ORDER_STATUSES = [
  "DRAFT",
  "PENDING",
  "CONFIRMED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "PROCESSING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_PAID",
];

const NEXT_STATUSES = {
  DRAFT: ["PENDING", "CANCELLED"],
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PICKUP_SCHEDULED", "PICKED_UP", "CANCELLED"],
  PICKUP_SCHEDULED: ["PICKED_UP", "CANCELLED"],
  PICKED_UP: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["READY_FOR_DELIVERY", "CANCELLED"],
  READY_FOR_DELIVERY: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_STYLES = {
  DRAFT: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  PENDING:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  CONFIRMED: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  PICKUP_SCHEDULED:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  PICKED_UP: "bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  PROCESSING:
    "bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  READY_FOR_DELIVERY:
    "bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
  OUT_FOR_DELIVERY:
    "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  DELIVERED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  CANCELLED: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const PAYMENT_STYLES = {
  PENDING:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  PAID: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  REFUNDED: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  PARTIALLY_PAID:
    "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500";

function formatLabel(value) {
  if (!value) return "Not specified";

  return String(value)
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatCurrency(value) {
  return `PKR ${Number(value || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value, includeTime = false) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return new Intl.DateTimeFormat("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

function getCustomerName(customer) {
  if (!customer) return "Unknown customer";

  const name = [customer.firstName, customer.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || customer.email || "Unknown customer";
}

function StatusBadge({ status, payment = false }) {
  const styles = payment ? PAYMENT_STYLES : STATUS_STYLES;

  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
        styles[status] ||
        "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      {formatLabel(status)}
    </span>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
        {label}
      </span>
      {children}
    </label>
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
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone]}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function EmptyState({ filtered, onClear }) {
  return (
    <div className="px-5 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        <ShoppingBag size={25} />
      </div>

      <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
        {filtered ? "No matching orders" : "No orders yet"}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
        {filtered
          ? "Try changing your search or filters to find the orders you need."
          : "Customer orders will appear here when they are created."}
      </p>

      {filtered && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
        >
          <FilterX size={16} />
          Clear filters
        </button>
      )}
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
        />
      ))}
    </div>
  );
}

function OrderItemImage({ item }) {
  const [imageFailed, setImageFailed] = useState(false);

  const imageUrl =
    item.service?.imageUrl?.trim() ||
    item.service?.category?.imageUrl?.trim() ||
    item.category?.imageUrl?.trim();

  if (!imageUrl || imageFailed) {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        <Package size={25} />
      </div>
    );
  }

  return (
    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
      <img
        src={imageUrl}
        alt={item.service?.name || item.name || "Laundry service"}
        onError={() => setImageFailed(true)}
        loading="lazy"
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function OrderDetailsModal({ order, onClose, onStatusUpdated }) {
  const [nextStatus, setNextStatus] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const allowedStatuses = NEXT_STATUSES[order.status] || [];
  const items = order.items || [];
  const fulfillments = order.fulfillments || [];
  const history = order.statusHistory || [];

  useEffect(() => {
    setNextStatus(allowedStatuses[0] || "");
  }, [order.id, order.status]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const handleStatusUpdate = async (event) => {
    event.preventDefault();

    if (!nextStatus || saving) return;

    setSaving(true);

    try {
      const updatedOrder = await orderService.updateOrderStatus(order.id, {
        status: nextStatus,
        note: note.trim(),
      });

      if (updatedOrder) {
        toast.success("Order status updated successfully.");
        onStatusUpdated(updatedOrder);
      } else {
        toast.success("Order status updated.");
        onStatusUpdated(null);
      }
    } catch (error) {
      toast.error(error.message || "Unable to update order status.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Order information
            </p>
            <h2
              id="order-details-title"
              className="mt-1 truncate text-lg font-extrabold text-slate-900 dark:text-white"
            >
              {order.orderNumber || "Order details"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close order details"
            className="shrink-0 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </header>

        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.paymentStatus} payment />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Created {formatDate(order.createdAt, true)}
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Customer information
              </h3>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {getCustomerName(order.customer)}
              </p>
              <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
                {order.customer?.email || "No email available"}
              </p>
              {order.customer?.id && (
                <p className="mt-2 text-xs text-slate-400">
                  Customer ID: {order.customer.id}
                </p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Order summary
              </h3>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3 text-slate-500 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between gap-3 text-slate-500 dark:text-slate-400">
                  <span>Delivery fee</span>
                  <span>{formatCurrency(order.deliveryFee)}</span>
                </div>
                {Number(order.discount || 0) > 0 && (
                  <div className="flex justify-between gap-3 text-emerald-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 border-t border-slate-200 pt-2 font-extrabold text-slate-900 dark:border-slate-700 dark:text-white">
                  <span>Total</span>
                  <span>
                    {formatCurrency(
                      order.totalAmount ?? order.total ?? order.grandTotal,
                    )}
                  </span>
                </div>
              </div>
            </section>
          </div>

          <section className="mt-6">
            <div className="mb-3 flex items-center gap-2">
              <Package size={18} className="text-teal-600 dark:text-teal-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Order items ({items.length})
              </h3>
            </div>

            {items.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                No item information is available.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                {items.map((item, index) => (
                  <div
                    key={item.id || `${item.serviceId || "item"}-${index}`}
                    className="flex items-center gap-3 border-b border-slate-100 p-3 last:border-b-0 dark:border-slate-800 sm:gap-4 sm:p-4"
                  >
                    <OrderItemImage item={item} />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-200">
                        {item.service?.name || item.name || "Laundry service"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.category?.name ||
                          item.service?.category?.name ||
                          "Service"}
                        {" · "}
                        Qty: {item.quantity ?? 1}
                        {item.unit ? ` · ${formatLabel(item.unit)}` : ""}
                      </p>
                    </div>

                    <p className="shrink-0 text-right text-sm font-bold text-slate-900 dark:text-white">
                      {formatCurrency(
                        item.subtotal ??
                          item.totalPrice ??
                          item.price ??
                          item.unitPrice,
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="mt-6">
            <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
              Fulfillment
            </h3>

            {fulfillments.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                No pickup or delivery fulfillment has been scheduled.
              </p>
            ) : (
              <div className="space-y-3">
                {fulfillments.map((fulfillment) => (
                  <div
                    key={fulfillment.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatLabel(
                          fulfillment.type || fulfillment.fulfillmentType,
                        )}
                      </p>
                      <StatusBadge status={fulfillment.status} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Scheduled: {formatDate(fulfillment.scheduledAt, true)}
                    </p>
                    {fulfillment.address && (
                      <p className="mt-2 text-sm leading-5 text-slate-600 dark:text-slate-300">
                        {[
                          fulfillment.address.addressLine1,
                          fulfillment.address.addressLine2,
                          fulfillment.address.city,
                        ]
                          .filter(Boolean)
                          .join(", ") || "Address information available"}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="mt-6">
            <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
              Status history
            </h3>

            {history.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                No status history is available.
              </p>
            ) : (
              <div className="space-y-0">
                {history.map((entry, index) => (
                  <div
                    key={entry.id || `${entry.status}-${index}`}
                    className="relative flex gap-3 pb-4 last:pb-0"
                  >
                    <div className="relative flex w-5 shrink-0 justify-center">
                      <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-teal-500 ring-4 ring-teal-50 dark:ring-teal-900/30" />
                      {index !== history.length - 1 && (
                        <span className="absolute top-5 h-full w-px bg-slate-200 dark:bg-slate-700" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {formatLabel(entry.status)}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatDate(entry.createdAt, true)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="mt-6 rounded-2xl border border-teal-100 bg-teal-50/70 p-4 dark:border-teal-900/50 dark:bg-teal-950/20 sm:p-5">
            <div className="flex items-center gap-2">
              <CheckCircle2
                size={18}
                className="text-teal-700 dark:text-teal-400"
              />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Update order status
              </h3>
            </div>

            {allowedStatuses.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                This order is in a final status. No further status changes are
                available.
              </p>
            ) : (
              <form onSubmit={handleStatusUpdate} className="mt-4 space-y-3">
                <Field label="Next status">
                  <select
                    value={nextStatus}
                    onChange={(event) => setNextStatus(event.target.value)}
                    className={inputClass}
                    disabled={saving}
                  >
                    {allowedStatuses.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Admin note (optional)">
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="Add a note about this status update..."
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving || !nextStatus}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={16} />
                    )}
                    {saving ? "Updating..." : "Update status"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}

export default function OrderManagementPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filters = useMemo(
    () => ({
      search,
      status,
      paymentStatus,
      dateFrom,
      dateTo,
      page,
      limit: PAGE_SIZE,
    }),
    [search, status, paymentStatus, dateFrom, dateTo, page],
  );

  const fetchOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const result = await orderService.getAdminOrders(filters);
        setOrders(result.orders);
        setPagination(result.pagination);

        if (selectedOrder?.id) {
          const refreshedOrder = result.orders.find(
            (order) => order.id === selectedOrder.id,
          );

          if (refreshedOrder) setSelectedOrder(refreshedOrder);
        }
      } catch (requestError) {
        setError(requestError.message || "Unable to load orders.");
        if (!silent) setOrders([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, selectedOrder?.id],
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const hasFilters = Boolean(
    search || status || paymentStatus || dateFrom || dateTo,
  );

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPaymentStatus("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const handleStatusUpdated = async (updatedOrder) => {
    if (updatedOrder) {
      setSelectedOrder(updatedOrder);
      setOrders((current) =>
        current.map((order) =>
          order.id === updatedOrder.id ? updatedOrder : order,
        ),
      );
    } else {
      setSelectedOrder(null);
    }

    await fetchOrders({ silent: true });
  };

  const currentPage = Number(pagination.page || page);
  const totalPages = Math.max(1, Number(pagination.totalPages || 1));
  const totalOrders = Number(pagination.total ?? orders.length);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
              <ShoppingBag size={17} />
              Administration
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Order Management
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Review customer orders, monitor payments, and manage order
              progress.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchOrders({ silent: true })}
            disabled={refreshing || loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            label="Orders in current results"
            value={totalOrders.toLocaleString("en-PK")}
            icon={ShoppingBag}
            tone="teal"
          />
          <SummaryCard
            label="Current page"
            value={`${currentPage} / ${totalPages}`}
            icon={CalendarDays}
            tone="blue"
          />
          <SummaryCard
            label="Orders per page"
            value={PAGE_SIZE}
            icon={Package}
            tone="amber"
          />
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Find orders
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Search and filter the order records.
              </p>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 dark:text-teal-400"
              >
                <FilterX size={15} />
                Clear filters
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="relative sm:col-span-2 xl:col-span-2">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search order or customer..."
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
              aria-label="Filter by order status"
            >
              <option value="">All order statuses</option>
              {ORDER_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>

            <select
              value={paymentStatus}
              onChange={(event) => {
                setPaymentStatus(event.target.value);
                setPage(1);
              }}
              className={inputClass}
              aria-label="Filter by payment status"
            >
              <option value="">All payment statuses</option>
              {PAYMENT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
                aria-label="From date"
                className={inputClass}
              />
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
                aria-label="To date"
                className={inputClass}
              />
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Date range: from and to dates are inclusive.
          </p>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                All orders
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {totalOrders.toLocaleString("en-PK")} matching order
                {totalOrders === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Clock3 size={14} />
              Latest orders first
            </div>
          </div>

          {loading ? (
            <LoadingRows />
          ) : error ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400">
                <AlertCircle size={23} />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                Unable to load orders
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {error}
              </p>
              <button
                type="button"
                onClick={() => fetchOrders()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          ) : orders.length === 0 ? (
            <EmptyState filtered={hasFilters} onClear={clearFilters} />
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[900px] text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/60">
                    <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="px-5 py-3">Order</th>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Total</th>
                      <th className="px-5 py-3">Order status</th>
                      <th className="px-5 py-3">Payment</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {orders.map((order) => (
                      <tr
                        key={order.id}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-4">
                          <div className="flex min-w-[190px] items-center gap-3">
                            <div className="relative">
                              <OrderItemImage item={order.items?.[0] || {}} />

                              {order.items?.length > 1 && (
                                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                                  {order.items.length}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                                {order.orderNumber || "Order"}
                              </p>
                              <p className="mt-1 truncate text-[11px] text-slate-400">
                                {order.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {getCustomerName(order.customer)}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {order.customer?.email || "No email"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(
                            order.totalAmount ??
                              order.total ??
                              order.grandTotal,
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={order.paymentStatus} payment />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-800 dark:hover:bg-teal-900/20 dark:hover:text-teal-400"
                          >
                            <Eye size={14} />
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 lg:hidden">
                {orders.map((order) => (
                  <article key={order.id} className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <OrderItemImage item={order.items?.[0] || {}} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                            {order.orderNumber || "Order"}
                          </p>
                          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            {getCustomerName(order.customer)}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {formatDate(order.createdAt, true)}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-extrabold text-slate-900 dark:text-white">
                        {formatCurrency(
                          order.totalAmount ?? order.total ?? order.grandTotal,
                        )}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <StatusBadge status={order.status} />
                      <StatusBadge status={order.paymentStatus} payment />
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-teal-900/20 dark:hover:text-teal-400"
                    >
                      <Eye size={15} />
                      View order details
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}

          {!loading && !error && orders.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 dark:border-slate-800 sm:flex-row sm:px-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {currentPage} of {totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusUpdated={handleStatusUpdated}
        />
      )}
    </DashboardLayout>
  );
}
