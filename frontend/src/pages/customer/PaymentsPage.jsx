import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Eye,
  FileText,
  LoaderCircle,
  Plus,
  RefreshCw,
  Receipt,
  Search,
  Wallet,
  X,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { orderService } from "../../services/orderService";
import { paymentService } from "../../services/paymentService";

const PAGE_SIZE = 10;

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "ONLINE", label: "Online" },
];

const PAYMENT_STATUS_CONFIG = {
  PENDING: {
    label: "Pending Review",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  PAID: {
    label: "Paid",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  PARTIALLY_PAID: {
    label: "Partially Paid",
    className:
      "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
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
};

const RESERVED_STATUSES = ["PENDING", "PAID", "PARTIALLY_PAID"];

const PAYMENT_FILTERS = [
  { value: "ALL", label: "All Payments" },
  { value: "PENDING", label: "Pending Review" },
  { value: "PAID", label: "Paid" },
  { value: "PARTIALLY_PAID", label: "Partially Paid" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

const METHOD_FILTERS = [
  { value: "ALL", label: "All Methods" },
  ...PAYMENT_METHODS,
];

const formatAmount = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value, includeTime = true) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
};

const formatLabel = (value) =>
  String(value || "Unknown")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getMethodLabel = (method) =>
  PAYMENT_METHODS.find((item) => item.value === method)?.label ||
  formatLabel(method);

const getStatusConfig = (status) =>
  PAYMENT_STATUS_CONFIG[status] || {
    label: formatLabel(status),
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };

function StatusBadge({ status }) {
  const config = getStatusConfig(status);

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function SummaryCard({ title, value, description, icon: Icon, tone }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    green:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
    amber:
      "bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 break-words text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${tones[tone]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function PaymentsSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-1 items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-3 w-28 rounded bg-slate-100 dark:bg-slate-800" />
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

function EmptyPayments({ hasFilters, onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        {hasFilters ? <Search size={28} /> : <CreditCard size={28} />}
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
        {hasFilters ? "No matching payments" : "No payments yet"}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        {hasFilters
          ? "We couldn't find any payments matching your search or selected filters. Try changing your filters."
          : "Payments you submit for your laundry orders will appear here."}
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

function PaymentCard({ payment, onViewDetails }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-900 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
            <CreditCard size={21} />
          </div>

          <div className="min-w-0">
            <h3 className="break-all text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
              {payment.order?.orderNumber || "Order payment"}
            </h3>

            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <CalendarDays size={13} />
              Submitted {formatDate(payment.createdAt)}
            </p>

            <p className="mt-1 truncate text-xs font-medium text-teal-700 dark:text-teal-400">
              {getMethodLabel(payment.method)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <StatusBadge status={payment.status} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 border-y border-slate-100 py-4 dark:border-slate-800 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Payment Amount
          </p>
          <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
            {formatAmount(payment.amount)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Payment Method
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <CreditCard
              size={14}
              className="text-teal-600 dark:text-teal-400"
            />
            {getMethodLabel(payment.method)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Transaction Reference
          </p>
          <p className="mt-1 break-all text-sm font-semibold text-slate-800 dark:text-slate-200">
            {payment.reference || payment.transactionId || "Not provided"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Status
          </span>
          <StatusBadge status={payment.status} />
        </div>

        <button
          type="button"
          onClick={() => onViewDetails(payment)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
        >
          <Eye size={16} />
          View Details
        </button>
      </div>
    </article>
  );
}

function PaymentDetailsModal({ payment, onClose }) {
  if (!payment) return null;

  const order = payment.order;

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
        aria-labelledby="payment-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Payment details
            </p>
            <h2
              id="payment-details-title"
              className="mt-1 break-all text-xl font-extrabold text-slate-900 dark:text-white"
            >
              {order?.orderNumber || "Order payment"}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Submitted on {formatDate(payment.createdAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment details"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-800/50">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Payment Amount
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {formatAmount(payment.amount)}
              </p>
            </div>
            <StatusBadge status={payment.status} />
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Receipt size={17} className="text-teal-600 dark:text-teal-400" />
              Payment Information
            </h3>

            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              {[
                ["Payment Method", getMethodLabel(payment.method)],
                ["Payment Status", formatLabel(payment.status)],
                ["Transaction ID", payment.transactionId || "Not provided"],
                ["Reference", payment.reference || "Not provided"],
                ["Submitted On", formatDate(payment.createdAt)],
                [
                  "Confirmed On",
                  payment.paidAt ? formatDate(payment.paidAt) : "Not confirmed",
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col gap-1 border-b border-slate-100 p-4 last:border-0 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {label}
                  </p>
                  <p className="break-all text-sm font-semibold text-slate-800 dark:text-slate-200 sm:text-right">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {order && (
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <FileText
                  size={17}
                  className="text-teal-600 dark:text-teal-400"
                />
                Related Order
              </h3>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Order Number
                    </p>
                    <p className="mt-1 break-all text-sm font-bold text-slate-900 dark:text-white">
                      {order.orderNumber || "Order"}
                    </p>
                  </div>

                  {order.paymentStatus && (
                    <StatusBadge status={order.paymentStatus} />
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Order Total
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {formatAmount(order.total)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Order Status
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {formatLabel(order.status)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {payment.notes && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Payment Notes
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
                {payment.notes}
              </p>
            </div>
          )}

          {payment.status === "PENDING" && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
              <Clock3 size={17} className="mt-0.5 shrink-0" />
              Your payment has been submitted and is awaiting admin review. Your
              order balance is reserved while it is pending.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function PaymentForm({
  payableOrders,
  selectedOrder,
  form,
  setForm,
  onOrderChange,
  onSubmit,
  submitting,
}) {
  return (
    <section
      id="payment-form-section"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          <Plus size={20} />
        </div>
        <div>
          <h2 className="font-bold text-slate-900 dark:text-white">
            Submit a Payment
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Record a payment for one of your orders.
          </p>
        </div>
      </div>

      {payableOrders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 px-5 py-9 text-center dark:border-slate-700">
          <CheckCircle2 size={30} className="mx-auto text-emerald-500" />
          <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
            No outstanding balances
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            You currently have no order balance available for payment.
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="payment-order"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Select Order
            </label>
            <select
              id="payment-order"
              value={form.orderId}
              onChange={(event) => onOrderChange(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {payableOrders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.orderNumber} — Balance:{" "}
                  {formatAmount(order.remainingBalance)}
                </option>
              ))}
            </select>

            {selectedOrder && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Order total: {formatAmount(selectedOrder.total)} · Remaining:{" "}
                {formatAmount(selectedOrder.remainingBalance)}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="payment-amount"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Payment Amount (PKR)
            </label>
            <input
              id="payment-amount"
              type="number"
              min="0.01"
              max={selectedOrder?.remainingBalance ?? undefined}
              step="0.01"
              value={form.amount}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  amount: event.target.value,
                }))
              }
              placeholder="Enter amount"
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            {selectedOrder && (
              <button
                type="button"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    amount: String(selectedOrder.remainingBalance),
                  }))
                }
                className="mt-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
              >
                Pay remaining balance
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor="payment-method"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Payment Method
            </label>
            <select
              id="payment-method"
              value={form.method}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  method: event.target.value,
                }))
              }
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="payment-reference"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Transaction Reference{" "}
              <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              id="payment-reference"
              type="text"
              maxLength={120}
              value={form.reference}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  reference: event.target.value,
                }))
              }
              placeholder="Receipt or transaction reference"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="payment-notes"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Notes{" "}
              <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <textarea
              id="payment-notes"
              rows={3}
              maxLength={500}
              value={form.notes}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
              placeholder="Add any details about this payment..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs leading-relaxed text-teal-800 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-300">
            Submitting records your payment details for admin review. Your order
            balance is reserved while the payment is pending.
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedOrder}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <CreditCard size={17} />
                Submit Payment
              </>
            )}
          </button>
        </form>
      )}
    </section>
  );
}

function OrderBalances({ orders, reservedAmounts, onSelectOrder }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
          <FileText size={20} />
        </div>
        <div>
          <h2 className="font-bold text-slate-900 dark:text-white">
            Order Balances
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Outstanding amount for each order.
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You haven't placed any orders yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders
            .filter((order) => order.status !== "CANCELLED")
            .map((order) => {
              const total = Number(order.total || 0);
              const reserved = reservedAmounts[order.id] || 0;
              const balance = Math.max(0, total - reserved);
              const isSettled = balance <= 0.009;

              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {order.orderNumber}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isSettled
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      }`}
                    >
                      {isSettled ? "Settled" : "Balance Due"}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Order Total
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {formatAmount(total)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Remaining
                      </p>
                      <p
                        className={`mt-1 text-sm font-bold ${
                          isSettled
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {formatAmount(balance)}
                      </p>
                    </div>
                  </div>

                  {!isSettled && (
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order.id, balance)}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
                    >
                      <ArrowDownLeft size={14} />
                      Select this order for payment
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </section>
  );
}

export default function PaymentsPage() {
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const [form, setForm] = useState({
    orderId: "",
    amount: "",
    method: "CASH",
    reference: "",
    notes: "",
  });

  const loadData = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [ordersResult, paymentsResult] = await Promise.all([
        orderService.getMyOrders(),
        paymentService.getMyPayments(),
      ]);

      const refreshedOrders = Array.isArray(ordersResult) ? ordersResult : [];
      const refreshedPayments = Array.isArray(paymentsResult)
        ? paymentsResult
        : [];

      setOrders(refreshedOrders);
      setPayments(refreshedPayments);

      setSelectedPayment((current) => {
        if (!current?.id) return current;
        return (
          refreshedPayments.find((payment) => payment.id === current.id) || null
        );
      });
    } catch (err) {
      const message =
        err?.message || "Unable to load your payment information.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const reservedAmounts = useMemo(
    () =>
      payments.reduce((totals, payment) => {
        if (payment.orderId && RESERVED_STATUSES.includes(payment.status)) {
          totals[payment.orderId] =
            (totals[payment.orderId] || 0) + Number(payment.amount || 0);
        }
        return totals;
      }, {}),
    [payments],
  );

  const payableOrders = useMemo(
    () =>
      orders
        .filter((order) => order.status !== "CANCELLED")
        .map((order) => {
          const total = Number(order.total || 0);
          const reserved = reservedAmounts[order.id] || 0;

          return {
            ...order,
            remainingBalance: Math.max(0, total - reserved),
          };
        })
        .filter((order) => order.remainingBalance > 0.009),
    [orders, reservedAmounts],
  );

  const selectedOrder = payableOrders.find(
    (order) => order.id === form.orderId,
  );

  useEffect(() => {
    if (!form.orderId && payableOrders.length > 0) {
      const firstOrder = payableOrders[0];
      setForm((current) => ({
        ...current,
        orderId: firstOrder.id,
        amount: String(firstOrder.remainingBalance),
      }));
      return;
    }

    if (form.orderId) {
      const currentOrder = payableOrders.find(
        (order) => order.id === form.orderId,
      );

      if (!currentOrder) {
        const nextOrder = payableOrders[0];
        setForm((current) => ({
          ...current,
          orderId: nextOrder?.id || "",
          amount: nextOrder ? String(nextOrder.remainingBalance) : "",
        }));
      }
    }
  }, [payableOrders, form.orderId]);

  const totalOutstanding = payableOrders.reduce(
    (sum, order) => sum + order.remainingBalance,
    0,
  );

  const totalSubmitted = payments
    .filter((payment) => RESERVED_STATUSES.includes(payment.status))
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const paidPayments = payments.filter(
    (payment) => payment.status === "PAID",
  ).length;

  const filteredPayments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return [...payments]
      .filter((payment) => {
        const matchesStatus =
          statusFilter === "ALL" || payment.status === statusFilter;

        const matchesMethod =
          methodFilter === "ALL" || payment.method === methodFilter;

        const searchableText = [
          payment.order?.orderNumber,
          payment.reference,
          payment.transactionId,
          payment.method,
          payment.status,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return (
          matchesStatus &&
          matchesMethod &&
          (!normalizedSearch || searchableText.includes(normalizedSearch))
        );
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime(),
      );
  }, [payments, search, statusFilter, methodFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPayments.length / PAGE_SIZE),
  );

  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const hasFilters =
    Boolean(search.trim()) || statusFilter !== "ALL" || methodFilter !== "ALL";

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, methodFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setMethodFilter("ALL");
    setCurrentPage(1);
  };

  const handleOrderChange = (orderId) => {
    const order = payableOrders.find((item) => item.id === orderId);

    setForm((current) => ({
      ...current,
      orderId,
      amount: order ? String(order.remainingBalance) : "",
    }));
  };

  const handleSelectOrder = (orderId, balance) => {
    setForm((current) => ({
      ...current,
      orderId,
      amount: String(balance),
    }));

    document
      .getElementById("payment-form-section")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedOrder) {
      toast.error("Please select an order with an outstanding balance.");
      return;
    }

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }

    if (amount > selectedOrder.remainingBalance + 0.009) {
      toast.error("Payment amount cannot exceed the remaining balance.");
      return;
    }

    setSubmitting(true);

    try {
      await paymentService.createPayment({
        orderId: form.orderId,
        amount,
        method: form.method,
        reference: form.reference.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });

      toast.success("Payment submitted successfully. It is awaiting review.");

      setForm((current) => ({
        ...current,
        amount: "",
        reference: "",
        notes: "",
      }));

      await loadData(true);
    } catch (err) {
      toast.error(err?.message || "Unable to submit your payment.");
    } finally {
      setSubmitting(false);
    }
  };

  const fromItem =
    filteredPayments.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;

  const toItem = Math.min(currentPage * PAGE_SIZE, filteredPayments.length);

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
              <CreditCard size={17} />
              Customer Workspace
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              My Payments
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Submit payments, check outstanding balances, and track payment
              history.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={loading || refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-400"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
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
                  Unable to load payment information
                </h3>
                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => loadData()}
              disabled={loading}
              className="shrink-0 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <PaymentsSkeleton />
        ) : (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SummaryCard
                title="Outstanding Balance"
                value={formatAmount(totalOutstanding)}
                description="Available balance across your orders"
                icon={Wallet}
                tone="blue"
              />

              <SummaryCard
                title="Submitted Payments"
                value={formatAmount(totalSubmitted)}
                description="Pending and confirmed payment amounts"
                icon={ArrowUpRight}
                tone="amber"
              />

              <SummaryCard
                title="Confirmed Payments"
                value={paidPayments}
                description="Payments marked as paid"
                icon={CheckCircle2}
                tone="green"
              />
            </section>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
              <PaymentForm
                payableOrders={payableOrders}
                selectedOrder={selectedOrder}
                form={form}
                setForm={setForm}
                onOrderChange={handleOrderChange}
                onSubmit={handleSubmit}
                submitting={submitting}
              />

              <OrderBalances
                orders={orders}
                reservedAmounts={reservedAmounts}
                onSelectOrder={handleSelectOrder}
              />
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
              <div className="mb-4">
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Payment History
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Review payments submitted for your orders.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by order number, reference, or transaction..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter payments by status"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {PAYMENT_FILTERS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={methodFilter}
                    onChange={(event) => setMethodFilter(event.target.value)}
                    aria-label="Filter payments by method"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {METHOD_FILTERS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {`Showing ${fromItem}–${toItem} of ${filteredPayments.length} payments`}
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

            {paginatedPayments.length === 0 ? (
              <EmptyPayments hasFilters={hasFilters} onClear={clearFilters} />
            ) : (
              <div className="space-y-4">
                {paginatedPayments.map((payment, index) => (
                  <PaymentCard
                    key={payment.id || index}
                    payment={payment}
                    onViewDetails={setSelectedPayment}
                  />
                ))}
              </div>
            )}

            {filteredPayments.length > PAGE_SIZE && (
              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Page {currentPage} of {totalPages}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-400"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-400"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {selectedPayment && (
        <PaymentDetailsModal
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
        />
      )}
    </DashboardLayout>
  );
}
