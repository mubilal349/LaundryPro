import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Eye,
  FilterX,
  History,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Wallet,
  X,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { paymentService } from "../../services/paymentService";

const PAGE_SIZE = 10;

const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "PARTIALLY_PAID",
  "FAILED",
  "REFUNDED",
];

const PAYMENT_METHODS = ["CASH", "CARD", "BANK_TRANSFER", "ONLINE"];

const NEXT_STATUSES = {
  PENDING: ["PAID", "FAILED"],
  PARTIALLY_PAID: ["PAID", "FAILED"],
  PAID: [],
  FAILED: [],
  REFUNDED: [],
};

const PAYMENT_STYLES = {
  PENDING:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  PAID: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  PARTIALLY_PAID:
    "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  REFUNDED: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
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

function getRefundTotals(payment) {
  const refunds = payment.refunds || [];

  const totalRefunded = refunds.reduce(
    (sum, refund) => sum + Number(refund.amount || 0),
    0,
  );

  const originalAmount = Number(payment.amount || 0);

  return {
    originalAmount,
    totalRefunded,
    remainingRefundable: Math.max(0, originalAmount - totalRefunded),
  };
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
        PAYMENT_STYLES[status] ||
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
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 break-words text-xl font-extrabold text-slate-900 dark:text-white">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}
        >
          <Icon size={21} />
        </div>
      </div>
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

function EmptyState({ filtered, onClear }) {
  return (
    <div className="px-5 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        <CreditCard size={25} />
      </div>

      <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
        {filtered ? "No matching payments" : "No payments yet"}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
        {filtered
          ? "Try changing your filters to find the payments you need."
          : "Customer payment submissions will appear here."}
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

function PaymentDetailsModal({ payment, onClose, onPaymentUpdated }) {
  const [nextStatus, setNextStatus] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [refundMode, setRefundMode] = useState("FULL");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const [saving, setSaving] = useState(false);
  const [refunding, setRefunding] = useState(false);

  const allowedStatuses = NEXT_STATUSES[payment.status] || [];
  const customer = payment.order?.customer;
  const order = payment.order;

  const refundTotals = getRefundTotals(payment);
  const canRefund =
    ["PAID", "PARTIALLY_PAID"].includes(payment.status) &&
    refundTotals.remainingRefundable > 0;

  const refunds = payment.refunds || [];

  useEffect(() => {
    setNextStatus(allowedStatuses[0] || "");
    setTransactionId(payment.transactionId || "");
    setReference(payment.reference || "");
    setNotes(payment.notes || "");

    setRefundMode("FULL");
    setRefundAmount(refundTotals.remainingRefundable.toFixed(2));
    setRefundReason("");
  }, [payment.id, payment.status]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving && !refunding) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving, refunding]);

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!nextStatus || saving) return;

    if (!allowedStatuses.includes(nextStatus)) {
      toast.error("That payment status transition is not allowed.");
      return;
    }

    setSaving(true);

    try {
      const result = await paymentService.updatePaymentStatus(payment.id, {
        status: nextStatus,
        transactionId: transactionId.trim() || undefined,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      toast.success("Payment status updated successfully.");
      onPaymentUpdated(result?.payment || null);
    } catch (error) {
      toast.error(error.message || "Unable to update payment status.");
    } finally {
      setSaving(false);
    }
  };

  const handleRefundModeChange = (mode) => {
    setRefundMode(mode);

    if (mode === "FULL") {
      setRefundAmount(refundTotals.remainingRefundable.toFixed(2));
    } else {
      setRefundAmount("");
    }
  };

  const handleRefund = async (event) => {
    event.preventDefault();

    if (refunding || !canRefund) return;

    const amount = Number(refundAmount);
    const reason = refundReason.trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a valid refund amount.");
      return;
    }

    if (amount > refundTotals.remainingRefundable + 0.000001) {
      toast.error("Refund amount exceeds the remaining refundable balance.");
      return;
    }

    if (reason.length < 3) {
      toast.error("Please provide a refund reason.");
      return;
    }

    const isFullRefund =
      Math.abs(amount - refundTotals.remainingRefundable) < 0.000001;

    const confirmed = window.confirm(
      `${isFullRefund ? "Process full" : "Process partial"} refund of ${formatCurrency(amount)} for payment ${payment.id}?`,
    );

    if (!confirmed) return;

    setRefunding(true);

    try {
      const result = await paymentService.processPaymentRefund(payment.id, {
        amount,
        reason,
      });

      toast.success(
        isFullRefund
          ? "Full refund processed successfully."
          : "Partial refund processed successfully.",
      );

      onPaymentUpdated(result?.payment || null);
    } catch (error) {
      toast.error(error.message || "Unable to process payment refund.");
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving && !refunding) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-details-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <header className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Payment information
            </p>
            <h2
              id="payment-details-title"
              className="mt-1 truncate text-lg font-extrabold text-slate-900 dark:text-white"
            >
              Payment details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving || refunding}
            aria-label="Close payment details"
            className="shrink-0 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </header>

        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={payment.status} />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Submitted {formatDate(payment.createdAt, true)}
            </span>
          </div>

          <section className="mt-5 rounded-2xl border border-teal-100 bg-teal-50/70 p-4 dark:border-teal-900/50 dark:bg-teal-950/20 sm:p-5">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              Original payment amount
            </p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {formatCurrency(payment.amount)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Method: {formatLabel(payment.method)}
            </p>
          </section>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Customer information
              </h3>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {getCustomerName(customer)}
              </p>
              <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
                {customer?.email || "No email available"}
              </p>
              {customer?.id && (
                <p className="mt-2 break-all text-xs text-slate-400">
                  Customer ID: {customer.id}
                </p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Order information
              </h3>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {order?.orderNumber || "Order unavailable"}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Order total: {formatCurrency(order?.total)}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Order payment status: {formatLabel(order?.paymentStatus)}
              </p>
              {order?.status && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Order status: {formatLabel(order.status)}
                </p>
              )}
            </section>
          </div>

          <section className="mt-5 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Transaction details
            </h3>

            <div className="mt-3 space-y-3 text-sm">
              <div className="flex flex-col justify-between gap-1 sm:flex-row">
                <span className="text-slate-500 dark:text-slate-400">
                  Transaction ID
                </span>
                <span className="break-all font-medium text-slate-800 dark:text-slate-200">
                  {payment.transactionId || "Not provided"}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-1 sm:flex-row">
                <span className="text-slate-500 dark:text-slate-400">
                  Reference
                </span>
                <span className="break-all font-medium text-slate-800 dark:text-slate-200">
                  {payment.reference || "Not provided"}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-1 sm:flex-row">
                <span className="text-slate-500 dark:text-slate-400">
                  Paid at
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {formatDate(payment.paidAt, true)}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Customer notes
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700 dark:text-slate-300">
                  {payment.notes || "No notes provided."}
                </p>
              </div>
            </div>
          </section>

          {/* Refund summary */}
          <section className="mt-5 rounded-2xl border border-slate-200 p-4 dark:border-slate-800 sm:p-5">
            <div className="flex items-center gap-2">
              <RotateCcw
                size={18}
                className="text-teal-700 dark:text-teal-400"
              />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Refund summary
              </h3>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Original amount
                </p>
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(refundTotals.originalAmount)}
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/30">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Total refunded
                </p>
                <p className="mt-1 text-base font-extrabold text-amber-800 dark:text-amber-300">
                  {formatCurrency(refundTotals.totalRefunded)}
                </p>
              </div>

              <div className="rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
                <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  Remaining refundable
                </p>
                <p className="mt-1 text-base font-extrabold text-teal-800 dark:text-teal-300">
                  {formatCurrency(refundTotals.remainingRefundable)}
                </p>
              </div>
            </div>
          </section>

          {/* Refund history */}
          <section className="mt-5 rounded-2xl border border-slate-200 p-4 dark:border-slate-800 sm:p-5">
            <div className="flex items-center gap-2">
              <History
                size={18}
                className="text-slate-600 dark:text-slate-300"
              />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Refund history
              </h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {refunds.length}
              </span>
            </div>

            {refunds.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 px-3 py-4 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                No refunds have been processed for this payment.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {refunds.map((refund) => (
                  <article
                    key={refund.id}
                    className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {formatCurrency(refund.amount)}
                      </p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(refund.createdAt, true)}
                      </span>
                    </div>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700 dark:text-slate-300">
                      {refund.reason}
                    </p>

                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Processed by:{" "}
                      {refund.processedBy?.name ||
                        refund.processedBy?.email ||
                        "Administrator"}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Process refund */}
          {canRefund && (
            <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/20 sm:p-5">
              <div className="flex items-center gap-2">
                <RotateCcw
                  size={18}
                  className="text-amber-700 dark:text-amber-400"
                />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Process a refund
                </h3>
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                You can refund the full remaining balance or enter a smaller
                amount for a partial refund. Previously refunded amounts cannot
                be refunded again.
              </p>

              <form onSubmit={handleRefund} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRefundModeChange("FULL")}
                    disabled={refunding}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                      refundMode === "FULL"
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    Full refund
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRefundModeChange("PARTIAL")}
                    disabled={refunding}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                      refundMode === "PARTIAL"
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    Partial refund
                  </button>
                </div>

                <Field label="Refund amount (PKR)">
                  <input
                    type="number"
                    min="0.01"
                    max={refundTotals.remainingRefundable}
                    step="0.01"
                    value={refundAmount}
                    onChange={(event) => setRefundAmount(event.target.value)}
                    className={inputClass}
                    placeholder="Enter refund amount"
                    disabled={refunding || refundMode === "FULL"}
                    required
                  />
                  <span className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400">
                    Maximum refundable amount:{" "}
                    {formatCurrency(refundTotals.remainingRefundable)}
                  </span>
                </Field>

                <Field label="Refund reason">
                  <textarea
                    rows={3}
                    maxLength={500}
                    minLength={3}
                    value={refundReason}
                    onChange={(event) => setRefundReason(event.target.value)}
                    className={inputClass}
                    placeholder="Explain why this refund is being processed..."
                    disabled={refunding}
                    required
                  />
                </Field>

                <div className="rounded-xl border border-amber-200 bg-white/70 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-slate-900/60 dark:text-amber-300">
                  Refund processing updates the payment and recalculates the
                  related order's payment status. Make sure the refund has
                  actually been handled through your payment method before
                  recording it here.
                </div>

                <button
                  type="submit"
                  disabled={
                    refunding ||
                    !refundAmount ||
                    Number(refundAmount) <= 0 ||
                    !refundReason.trim()
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {refunding ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <RotateCcw size={16} />
                  )}
                  {refunding ? "Processing refund..." : "Process refund"}
                </button>
              </form>
            </section>
          )}

          {!canRefund && payment.status === "REFUNDED" && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              This payment has been fully refunded. No additional refunds are
              available.
            </div>
          )}

          {/* Payment status review */}
          <section className="mt-5 rounded-2xl border border-teal-100 bg-teal-50/70 p-4 dark:border-teal-900/50 dark:bg-teal-950/20 sm:p-5">
            <div className="flex items-center gap-2">
              <CheckCircle2
                size={18}
                className="text-teal-700 dark:text-teal-400"
              />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Review payment
              </h3>
            </div>

            {allowedStatuses.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                This payment is in a final status. No further status changes are
                available.
              </p>
            ) : (
              <form onSubmit={handleUpdate} className="mt-4 space-y-3">
                <Field label="New payment status">
                  <select
                    value={nextStatus}
                    onChange={(event) => setNextStatus(event.target.value)}
                    className={inputClass}
                    disabled={saving}
                    required
                  >
                    {allowedStatuses.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Transaction ID (optional)">
                  <input
                    type="text"
                    maxLength={120}
                    value={transactionId}
                    onChange={(event) => setTransactionId(event.target.value)}
                    placeholder="Enter transaction ID"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Reference (optional)">
                  <input
                    type="text"
                    maxLength={120}
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    placeholder="Enter payment reference"
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <Field label="Admin notes (optional)">
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Add review notes..."
                    className={inputClass}
                    disabled={saving}
                  />
                </Field>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                  Updating the payment status may also update the related
                  order's payment status.
                </div>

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
                    {saving ? "Updating..." : "Update payment"}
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

export default function PaymentManagementPage() {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);

  const filters = useMemo(
    () => ({
      status,
      method,
      page,
      limit: PAGE_SIZE,
    }),
    [status, method, page],
  );

  const fetchPayments = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const result = await paymentService.getAdminPayments(filters);

        setPayments(result.payments || []);
        setPagination(
          result.pagination || {
            page,
            limit: PAGE_SIZE,
            total: 0,
            totalPages: 1,
          },
        );
      } catch (requestError) {
        setError(requestError.message || "Unable to load payments.");

        if (!silent) {
          setPayments([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, page],
  );

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const hasFilters = Boolean(status || method);

  const clearFilters = () => {
    setStatus("");
    setMethod("");
    setPage(1);
  };

  const handlePaymentUpdated = async (updatedPayment) => {
    if (updatedPayment) {
      setSelectedPayment(updatedPayment);

      setPayments((current) =>
        current.map((payment) =>
          payment.id === updatedPayment.id ? updatedPayment : payment,
        ),
      );
    } else {
      setSelectedPayment(null);
    }

    await fetchPayments({ silent: true });
  };

  const currentPage = Number(pagination.page || page);
  const totalPages = Math.max(1, Number(pagination.totalPages || 1));
  const totalPayments = Number(pagination.total ?? payments.length);

  const currentPending = payments.filter(
    (payment) => payment.status === "PENDING",
  ).length;

  const currentPaidAmount = payments
    .filter((payment) => ["PAID", "PARTIALLY_PAID"].includes(payment.status))
    .reduce((sum, payment) => {
      const { totalRefunded } = getRefundTotals(payment);
      return sum + Math.max(0, Number(payment.amount || 0) - totalRefunded);
    }, 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
              <Wallet size={17} />
              Administration
            </div>

            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Payment Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Review customer payments, verify transaction details, manage
              payment statuses, and process full or partial refunds.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchPayments({ silent: true })}
            disabled={refreshing || loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            label="Payments in current results"
            value={totalPayments.toLocaleString("en-PK")}
            icon={CreditCard}
            tone="teal"
          />

          <SummaryCard
            label="Pending review (current page)"
            value={currentPending}
            icon={Clock3}
            tone="amber"
          />

          <SummaryCard
            label="Net confirmed amount (current page)"
            value={formatCurrency(currentPaidAmount)}
            icon={CheckCircle2}
            tone="blue"
          />
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Find payments
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Filter payment records by status or payment method.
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

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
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

            <select
              value={method}
              onChange={(event) => {
                setMethod(event.target.value);
                setPage(1);
              }}
              className={inputClass}
              aria-label="Filter by payment method"
            >
              <option value="">All payment methods</option>
              {PAYMENT_METHODS.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                All payments
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {totalPayments.toLocaleString("en-PK")} matching payment
                {totalPayments === 1 ? "" : "s"}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <CalendarDays size={14} />
              Latest payments first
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
                Unable to load payments
              </h3>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {error}
              </p>

              <button
                type="button"
                onClick={() => fetchPayments()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          ) : payments.length === 0 ? (
            <EmptyState filtered={hasFilters} onClear={clearFilters} />
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[950px] text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/60">
                    <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="px-5 py-3">Order / Payment</th>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Method</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {payments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-4">
                          <div className="min-w-[170px]">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {payment.order?.orderNumber ||
                                "Order unavailable"}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-slate-400">
                              {payment.id}
                            </p>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {getCustomerName(payment.order?.customer)}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {payment.order?.customer?.email || "No email"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatLabel(payment.method)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(payment.createdAt)}
                        </td>

                        <td className="px-5 py-4 text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(payment.amount)}
                          {Number(payment.amount) !==
                            getRefundTotals(payment).remainingRefundable && (
                            <p className="mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                              Net:{" "}
                              {formatCurrency(
                                getRefundTotals(payment).remainingRefundable,
                              )}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={payment.status} />
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedPayment(payment)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-800 dark:hover:bg-teal-900/20 dark:hover:text-teal-400"
                          >
                            <Eye size={14} />
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 lg:hidden">
                {payments.map((payment) => (
                  <article key={payment.id} className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                          {payment.order?.orderNumber || "Order unavailable"}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                          {getCustomerName(payment.order?.customer)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(payment.createdAt, true)}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {formatCurrency(payment.amount)}
                        </p>
                        {getRefundTotals(payment).totalRefunded > 0 && (
                          <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                            Refunded{" "}
                            {formatCurrency(
                              getRefundTotals(payment).totalRefunded,
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <StatusBadge status={payment.status} />
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {formatLabel(payment.method)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedPayment(payment)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-teal-900/20 dark:hover:text-teal-400"
                    >
                      <Eye size={15} />
                      Review payment
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}

          {!loading && !error && payments.length > 0 && (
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

      {selectedPayment && (
        <PaymentDetailsModal
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
          onPaymentUpdated={handlePaymentUpdated}
        />
      )}
    </DashboardLayout>
  );
}
