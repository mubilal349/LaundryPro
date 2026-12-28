import { useEffect, useMemo, useState } from "react";
import {
  Package,
  Search,
  CalendarDays,
  CreditCard,
  Clock3,
  Eye,
  X,
  RefreshCw,
  AlertCircle,
  ShoppingBag,
  MapPin,
  Receipt,
  Layers3,
  History,
  CheckCircle2,
  Circle,
  Ban,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { orderService } from "../../services/orderService";

const STATUS_CONFIG = {
  DRAFT: {
    label: "Draft",
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
  PENDING: {
    label: "Pending",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  CONFIRMED: {
    label: "Confirmed",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  PICKUP_SCHEDULED: {
    label: "Pickup Scheduled",
    className:
      "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  },
  PICKED_UP: {
    label: "Picked Up",
    className:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  },
  PROCESSING: {
    label: "Processing",
    className:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  },
  READY_FOR_DELIVERY: {
    label: "Ready for Delivery",
    className:
      "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    className:
      "bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  },
  DELIVERED: {
    label: "Delivered",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
};

const PAYMENT_CONFIG = {
  PENDING: {
    label: "Pending",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  PAID: {
    label: "Paid",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  FAILED: {
    label: "Failed",
    className: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
  REFUNDED: {
    label: "Refunded",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  PARTIALLY_PAID: {
    label: "Partially Paid",
    className:
      "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  },
};

const FILTER_OPTIONS = [
  { value: "ALL", label: "All Orders" },
  ...Object.entries(STATUS_CONFIG)
    .filter(([status]) => status !== "DRAFT")
    .map(([value, config]) => ({ value, label: config.label })),
];

const formatStatus = (status) =>
  String(status || "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDate = (value, includeTime = false) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
};

const formatAmount = (amount) => {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";

  return `PKR ${value.toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const getStatusConfig = (status) =>
  STATUS_CONFIG[status] || {
    label: formatStatus(status),
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };

const getPaymentConfig = (status) =>
  PAYMENT_CONFIG[status] || {
    label: formatStatus(status),
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };

const getPickupFulfillment = (order) =>
  order.fulfillments?.find(
    (fulfillment) => String(fulfillment.type || "").toUpperCase() === "PICKUP",
  ) || order.fulfillments?.[0];

const getServiceNames = (order) =>
  (order.items || []).map((item) => item.service?.name).filter(Boolean);

const canCancelOrder = (status) =>
  ["DRAFT", "PENDING"].includes(String(status || "").toUpperCase());

function StatusBadge({ status, payment = false }) {
  const config = payment ? getPaymentConfig(status) : getStatusConfig(status);

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-1 items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
            <div className="h-7 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="hidden h-12 rounded-lg bg-slate-100 dark:bg-slate-800 sm:block" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyOrders({ hasFilters, onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        {hasFilters ? <Search size={28} /> : <ShoppingBag size={28} />}
      </div>
      <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
        {hasFilters ? "No matching orders" : "No orders yet"}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        {hasFilters
          ? "We couldn't find any orders matching your search or selected status. Try changing your filters."
          : "Your laundry orders will appear here after you place your first order."}
      </p>
      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

function TrackingTimeline({ order }) {
  const history = [...(order.statusHistory || [])].sort(
    (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
  );

  return (
    <section>
      <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
        <History size={17} className="text-teal-600 dark:text-teal-400" />
        Order Tracking
      </h3>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Tracking updates will appear here when your order status changes.
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5">
          <div className="relative space-y-0">
            {history.map((entry, index) => {
              const isLast = index === history.length - 1;

              return (
                <div
                  key={
                    entry.id || `${entry.newStatus}-${entry.createdAt}-${index}`
                  }
                  className="relative flex gap-3 pb-6 last:pb-0"
                >
                  {!isLast && (
                    <span className="absolute left-[11px] top-6 h-[calc(100%-8px)] w-px bg-slate-200 dark:bg-slate-700" />
                  )}
                  <span className="relative z-[1] flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400">
                    {isLast ? <CheckCircle2 size={17} /> : <Circle size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {getStatusConfig(entry.newStatus).label}
                      </p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(entry.createdAt, true)}
                      </span>
                    </div>
                    {entry.previousStatus && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Previous status:{" "}
                        {getStatusConfig(entry.previousStatus).label}
                      </p>
                    )}
                    {entry.note && (
                      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {entry.note}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function OrderDetailsModal({
  order,
  onClose,
  onCancel,
  cancelling,
  actionMessage,
}) {
  if (!order) return null;

  const pickup = getPickupFulfillment(order);
  const address = pickup?.address;

  const addressText = address
    ? [
        address.addressLine1,
        address.addressLine2,
        address.street,
        address.city,
        address.state,
        address.postalCode,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !cancelling) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Order details
            </p>
            <h2
              id="order-details-title"
              className="mt-1 break-all text-xl font-extrabold text-slate-900 dark:text-white"
            >
              {order.orderNumber || "Order"}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={cancelling}
            aria-label="Close order details"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} payment />
          </div>

          {actionMessage && (
            <div
              className={`rounded-xl border p-3 text-sm ${
                actionMessage.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400"
                  : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <TrackingTimeline order={order} />

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Layers3 size={17} className="text-teal-600 dark:text-teal-400" />
              Ordered Services
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              {order.items?.length ? (
                order.items.map((item, index) => (
                  <div
                    key={item.id || item.serviceId || index}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 last:border-0 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {item.service?.name || "Laundry service"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Quantity: {item.quantity ?? 1}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-slate-900 dark:text-white">
                      {formatAmount(item.totalPrice)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="p-4 text-sm text-slate-500 dark:text-slate-400">
                  No item information is available.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <CalendarDays size={15} />
                Pickup Schedule
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                {formatDate(pickup?.scheduledAt, true)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <MapPin size={15} />
                Pickup Address
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                {addressText || "Address information unavailable"}
              </p>
            </div>
          </div>

          {order.customerNotes && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Your Order Notes
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                {order.customerNotes}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Receipt size={17} className="text-teal-600 dark:text-teal-400" />
              Order Summary
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-3 text-slate-500 dark:text-slate-400">
                <span>Subtotal</span>
                <span>{formatAmount(order.subtotal)}</span>
              </div>
              <div className="flex justify-between gap-3 text-slate-500 dark:text-slate-400">
                <span>Tax</span>
                <span>{formatAmount(order.tax)}</span>
              </div>
              <div className="flex justify-between gap-3 text-slate-500 dark:text-slate-400">
                <span>Discount</span>
                <span>{formatAmount(order.discount)}</span>
              </div>
              <div className="mt-3 flex justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-700">
                <span className="font-bold text-slate-900 dark:text-white">
                  Total
                </span>
                <span className="font-extrabold text-teal-700 dark:text-teal-400">
                  {formatAmount(order.total)}
                </span>
              </div>
            </div>
          </div>

          {canCancelOrder(order.status) && (
            <div className="border-t border-slate-200 pt-5 dark:border-slate-700">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Need to cancel this order?
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Cancellation is available before the order is confirmed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={cancelling}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  {cancelling ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Ban size={16} />
                  )}
                  {cancelling ? "Cancelling..." : "Cancel Order"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function OrderCard({ order, onViewDetails }) {
  const pickup = getPickupFulfillment(order);
  const serviceNames = getServiceNames(order);
  const itemCount = (order.items || []).reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-900 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
            <Package size={22} />
          </div>
          <div className="min-w-0">
            <h3 className="break-all text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
              {order.orderNumber || "Order"}
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <CalendarDays size={13} />
              Placed {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <StatusBadge status={order.status} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 border-y border-slate-100 py-4 dark:border-slate-800 sm:grid-cols-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Services
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
            {serviceNames.length
              ? serviceNames.join(", ")
              : `${order.items?.length || 0} service items`}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            {itemCount} total {itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pickup Schedule
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <Clock3 size={14} className="text-teal-600 dark:text-teal-400" />
            {formatDate(pickup?.scheduledAt)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Amount
          </p>
          <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
            {formatAmount(order.total)}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CreditCard size={13} />
            Payment: {formatStatus(order.paymentStatus)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Payment status
          </span>
          <StatusBadge status={order.paymentStatus} payment />
        </div>
        <button
          type="button"
          onClick={() => onViewDetails(order)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
        >
          <Eye size={16} />
          View Details
        </button>
      </div>
    </article>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await orderService.getMyOrders();
      setOrders(Array.isArray(response) ? response : []);
    } catch (requestError) {
      setError(
        requestError.message || "Unable to load your orders. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return [...orders]
      .filter((order) => {
        const matchesStatus =
          statusFilter === "ALL" || order.status === statusFilter;
        const searchableText = [
          order.orderNumber,
          ...(order.items || []).map((item) => item.service?.name),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return (
          matchesStatus &&
          (!normalizedSearch || searchableText.includes(normalizedSearch))
        );
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime(),
      );
  }, [orders, search, statusFilter]);

  const activeOrders = orders.filter(
    (order) =>
      !["DELIVERED", "CANCELLED"].includes(
        String(order.status || "").toUpperCase(),
      ),
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "DELIVERED",
  ).length;
  const hasFilters = Boolean(search.trim()) || statusFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder || !canCancelOrder(selectedOrder.status) || cancelling)
      return;

    const confirmed = window.confirm(
      `Are you sure you want to cancel order ${selectedOrder.orderNumber || ""}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setCancelling(true);
      setActionMessage(null);

      const updatedOrder = await orderService.cancelOrder(selectedOrder.id);

      if (!updatedOrder) {
        throw new Error(
          "The order cancellation response was empty. Please refresh and check the order status.",
        );
      }

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === updatedOrder.id ? updatedOrder : order,
        ),
      );
      setSelectedOrder(updatedOrder);
      setActionMessage({
        type: "success",
        text: "Your order has been cancelled successfully.",
      });
    } catch (requestError) {
      setActionMessage({
        type: "error",
        text:
          requestError.message ||
          "Unable to cancel this order. Please try again.",
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
              <ShoppingBag size={17} />
              Customer Workspace
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              View your laundry orders, track progress, payment status, and
              pickup schedules.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchOrders}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-400"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Total Orders
              </p>
              <Package className="text-teal-600 dark:text-teal-400" size={20} />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {loading ? "—" : orders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Active Orders
              </p>
              <Clock3
                className="text-amber-600 dark:text-amber-400"
                size={20}
              />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {loading ? "—" : activeOrders}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Completed Orders
              </p>
              <ShoppingBag
                className="text-emerald-600 dark:text-emerald-400"
                size={20}
              />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {loading ? "—" : completedOrders}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by order number or service..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter orders by status"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:w-56"
            >
              {FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {loading
                ? "Loading orders..."
                : `Showing ${filteredOrders.length} of ${orders.length} orders`}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>

        {error && (
          <div className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle
                size={20}
                className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
              />
              <div>
                <h3 className="text-sm font-bold text-red-800 dark:text-red-300">
                  Unable to load your orders
                </h3>
                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchOrders}
              disabled={loading}
              className="shrink-0 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <OrdersSkeleton />
        ) : error ? null : filteredOrders.length === 0 ? (
          <EmptyOrders hasFilters={hasFilters} onClear={clearFilters} />
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order, index) => (
              <OrderCard
                key={order.id || order.orderNumber || index}
                order={order}
                onViewDetails={(selected) => {
                  setActionMessage(null);
                  setSelectedOrder(selected);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => {
            if (!cancelling) {
              setSelectedOrder(null);
              setActionMessage(null);
            }
          }}
          onCancel={handleCancelOrder}
          cancelling={cancelling}
          actionMessage={actionMessage}
        />
      )}
    </DashboardLayout>
  );
}
