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
  CheckCircle2,
  Circle,
  Ban,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import FulfillmentOtpPanel from "../../components/customer/FulfillmentOtpPanel";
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
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PICKUP_SCHEDULED", label: "Pickup Scheduled" },
  { value: "PICKED_UP", label: "Picked Up" },
  { value: "PROCESSING", label: "Processing" },
  { value: "READY_FOR_DELIVERY", label: "Ready for Delivery" },
  { value: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const TRACKING_STAGES = [
  {
    key: "PENDING",
    label: "Pending",
    description: "Your order has been placed and is awaiting confirmation.",
  },
  {
    key: "CONFIRMED",
    label: "Confirmed",
    description:
      "Your order has been confirmed and pickup arrangements are underway.",
    statuses: ["CONFIRMED", "PICKUP_SCHEDULED"],
  },
  {
    key: "PICKED_UP",
    label: "Picked Up",
    description: "Your laundry has been collected.",
  },
  {
    key: "PROCESSING",
    label: "Processing",
    description: "Your laundry is currently being cleaned.",
  },
  {
    key: "READY_FOR_DELIVERY",
    label: "Ready for Delivery",
    description: "Your laundry is ready and awaiting delivery.",
  },
  {
    key: "OUT_FOR_DELIVERY",
    label: "Out for Delivery",
    description: "Your order is on its way to your address.",
  },
  {
    key: "DELIVERED",
    label: "Delivered",
    description: "Your laundry order has been successfully delivered.",
  },
];

const STATUS_STAGE_INDEX = {
  PENDING: 0,
  CONFIRMED: 1,
  PICKUP_SCHEDULED: 1,
  PICKED_UP: 2,
  PROCESSING: 3,
  READY_FOR_DELIVERY: 4,
  OUT_FOR_DELIVERY: 5,
  DELIVERED: 6,
};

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

/**
 * Uses the service image first, then its category image.
 * Falls back to the Package icon if no valid image is available.
 */
function OrderServiceImage({ item, className = "" }) {
  const [imageFailed, setImageFailed] = useState(false);

  const imageUrl =
    item?.service?.imageUrl?.trim() ||
    item?.service?.category?.imageUrl?.trim() ||
    item?.category?.imageUrl?.trim() ||
    "";

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  if (!imageUrl || imageFailed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400 ${className}`}
      >
        <Package size={22} />
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800 ${className}`}
    >
      <img
        src={imageUrl}
        alt={item?.service?.name || "Laundry service"}
        loading="lazy"
        onError={() => setImageFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function getStatusHistory(order) {
  return [...(order.statusHistory || [])].sort(
    (a, b) =>
      new Date(a.createdAt || 0).getTime() -
      new Date(b.createdAt || 0).getTime(),
  );
}

function TrackingTimeline({ order }) {
  const currentStatus = String(order.status || "").toUpperCase();
  const currentIndex = STATUS_STAGE_INDEX[currentStatus];
  const history = getStatusHistory(order);

  if (currentStatus === "CANCELLED") {
    return (
      <section className="rounded-2xl border border-red-200 bg-red-50/70 p-5 dark:border-red-900/50 dark:bg-red-950/20">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400">
            <Ban size={21} />
          </div>
          <div>
            <h3 className="font-bold text-red-800 dark:text-red-300">
              Order Cancelled
            </h3>
            <p className="mt-1 text-xs text-red-700 dark:text-red-400">
              This order is no longer being processed.
            </p>
          </div>
        </div>

        {history
          .filter((entry) => entry.newStatus === "CANCELLED")
          .map((entry, index) => (
            <div
              key={entry.id || index}
              className="mt-4 border-t border-red-200 pt-3 dark:border-red-900/50"
            >
              <p className="text-xs font-semibold text-red-800 dark:text-red-300">
                Cancelled on {formatDate(entry.createdAt, true)}
              </p>
              {entry.note && (
                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {entry.note}
                </p>
              )}
            </div>
          ))}
      </section>
    );
  }

  const getStageHistory = (stage) => {
    const acceptedStatuses = stage.statuses || [stage.key];

    return history.filter((entry) =>
      acceptedStatuses.includes(String(entry.newStatus || "").toUpperCase()),
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/40 sm:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Package size={19} className="text-teal-600 dark:text-teal-400" />
            Order Tracking
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Follow your order from placement to delivery.
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="relative">
        {TRACKING_STAGES.map((stage, index) => {
          const isCompleted =
            currentIndex !== undefined && index < currentIndex;
          const isCurrent = currentIndex === index;
          const isUpcoming = currentIndex === undefined || index > currentIndex;
          const stageHistory = getStageHistory(stage);
          const latestHistory = stageHistory.at(-1);

          const eventDate =
            latestHistory?.createdAt ||
            (stage.key === "PENDING" && index === 0 ? order.createdAt : null);

          const eventNote = latestHistory?.note;

          return (
            <div key={stage.key} className="relative flex gap-4">
              <div className="relative flex w-9 shrink-0 flex-col items-center">
                <div
                  className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors ${
                    isCompleted
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : isCurrent
                        ? "border-teal-600 bg-teal-600 text-white shadow-md shadow-teal-600/20"
                        : "border-slate-200 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-500"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 size={19} />
                  ) : isCurrent ? (
                    <Clock3 size={18} />
                  ) : (
                    <Circle size={16} />
                  )}
                </div>

                {index !== TRACKING_STAGES.length - 1 && (
                  <div
                    className={`my-1 min-h-[38px] w-0.5 flex-1 ${
                      isCompleted
                        ? "bg-emerald-500"
                        : "bg-slate-200 dark:bg-slate-700"
                    }`}
                  />
                )}
              </div>

              <div
                className={`min-w-0 flex-1 ${index !== TRACKING_STAGES.length - 1 ? "pb-6" : "pb-1"}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h4
                    className={`text-sm font-bold ${
                      isUpcoming
                        ? "text-slate-400 dark:text-slate-500"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {stage.label}
                  </h4>

                  {isCurrent && (
                    <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
                      Current status
                    </span>
                  )}

                  {isCompleted && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                      Completed
                    </span>
                  )}
                </div>

                <p
                  className={`mt-1 text-xs leading-5 ${
                    isUpcoming
                      ? "text-slate-400 dark:text-slate-500"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {stage.description}
                </p>

                {(isCompleted || isCurrent) && eventDate && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <CalendarDays size={12} />
                    {formatDate(eventDate, true)}
                  </p>
                )}

                {(isCompleted || isCurrent) && eventNote && (
                  <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {eventNote}
                  </div>
                )}

                {isUpcoming && (
                  <p className="mt-2 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    Awaiting update
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {currentIndex === undefined && currentStatus !== "CANCELLED" && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300">
          Your order is currently {formatStatus(currentStatus)}. Tracking will
          update when it enters the processing stages.
        </div>
      )}
    </section>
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

function OrderDetailsModal({ order, onClose }) {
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
        if (event.target === event.currentTarget) onClose();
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
            aria-label="Close order details"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.paymentStatus} payment />
          </div>

          <TrackingTimeline order={order} />

          <FulfillmentOtpPanel fulfillments={order.fulfillments || []} />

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
                    <div className="flex min-w-0 items-center gap-3">
                      <OrderServiceImage item={item} className="h-12 w-12" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {item.service?.name || "Laundry service"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Quantity: {item.quantity ?? 1}
                        </p>
                      </div>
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
        </div>
      </section>
    </div>
  );
}

function CompactOrderTracking({ order }) {
  const currentStatus = String(order.status || "").toUpperCase();
  const currentIndex = STATUS_STAGE_INDEX[currentStatus];

  if (currentStatus === "CANCELLED") {
    return (
      <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 dark:border-red-900/50 dark:bg-red-950/20">
        <Ban size={17} className="shrink-0 text-red-600 dark:text-red-400" />
        <div>
          <p className="text-xs font-bold text-red-800 dark:text-red-300">
            Order Cancelled
          </p>
          <p className="mt-0.5 text-xs text-red-700 dark:text-red-400">
            This order is no longer being processed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/40">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Order Tracking
          </h4>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Your order progress
          </p>
        </div>
        <StatusBadge status={currentStatus} />
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-[540px] items-start">
          {TRACKING_STAGES.map((stage, index) => {
            const completed =
              currentIndex !== undefined && index < currentIndex;
            const current = currentIndex === index;
            const upcoming = currentIndex === undefined || index > currentIndex;

            return (
              <div
                key={stage.key}
                className="relative flex flex-1 flex-col items-center"
              >
                <div className="flex w-full items-center">
                  {index > 0 && (
                    <div
                      className={`h-1 flex-1 ${
                        completed || current
                          ? "bg-emerald-500"
                          : "bg-slate-200 dark:bg-slate-700"
                      }`}
                    />
                  )}

                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                      completed
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : current
                          ? "border-teal-600 bg-teal-600 text-white"
                          : "border-slate-300 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-900"
                    }`}
                  >
                    {completed ? (
                      <CheckCircle2 size={16} />
                    ) : current ? (
                      <Clock3 size={15} />
                    ) : (
                      <Circle size={13} />
                    )}
                  </div>

                  {index !== TRACKING_STAGES.length - 1 && (
                    <div
                      className={`h-1 flex-1 ${
                        completed
                          ? "bg-emerald-500"
                          : "bg-slate-200 dark:bg-slate-700"
                      }`}
                    />
                  )}
                </div>

                <p
                  className={`mt-2 text-center text-[10px] font-semibold ${
                    upcoming
                      ? "text-slate-400 dark:text-slate-500"
                      : current
                        ? "text-teal-700 dark:text-teal-400"
                        : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {stage.label}
                </p>

                {current && (
                  <span className="mt-1 text-[9px] font-bold uppercase tracking-wide text-teal-600 dark:text-teal-400">
                    Current
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OrderCard({ order, onViewDetails }) {
  const pickup = getPickupFulfillment(order);
  const serviceNames = getServiceNames(order);
  const firstItem = order.items?.[0];

  const itemCount = (order.items || []).reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-900 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <OrderServiceImage item={firstItem} className="h-12 w-12" />

          <div className="min-w-0">
            <h3 className="break-all text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
              {order.orderNumber || "Order"}
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <CalendarDays size={13} />
              Placed {formatDate(order.createdAt)}
            </p>
            {firstItem?.service?.name && (
              <p className="mt-1 truncate text-xs font-medium text-teal-700 dark:text-teal-400">
                {firstItem.service.name}
                {order.items?.length > 1
                  ? ` + ${order.items.length - 1} more`
                  : ""}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <StatusBadge status={order.status} />
        </div>
      </div>

      <CompactOrderTracking order={order} />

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

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await orderService.getMyOrders();
      const refreshedOrders = Array.isArray(response) ? response : [];

      setOrders(refreshedOrders);

      if (selectedOrder?.id) {
        const refreshedOrder = refreshedOrders.find(
          (order) => order.id === selectedOrder.id,
        );

        if (refreshedOrder) setSelectedOrder(refreshedOrder);
      }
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
    // Initial fetch only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
              View your laundry orders, payment status, and pickup schedules.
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
                onViewDetails={setSelectedOrder}
              />
            ))}
          </div>
        )}
      </div>

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </DashboardLayout>
  );
}
