import {
  Package,
  CalendarDays,
  ShoppingBag,
  ArrowDownToLine,
  UserRound,
} from "lucide-react";

const statusStyles = {
  DRAFT: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  PENDING:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  CONFIRMED: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  PICKUP_SCHEDULED:
    "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  PICKED_UP:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  PROCESSING:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  READY_FOR_DELIVERY:
    "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  OUT_FOR_DELIVERY:
    "bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  DELIVERED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  CANCELLED: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const formatStatus = (status = "UNKNOWN") =>
  status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
};

const formatAmount = (amount) => {
  const value = Number(amount ?? 0);

  if (!Number.isFinite(value)) return "N/A";

  return value.toLocaleString("en", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

function OrderRow({ order, isAdmin }) {
  const items = order.items ?? [];

  const serviceNames = [
    ...new Set(items.map((item) => item.service?.name).filter(Boolean)),
  ];

  const customerName = [order.customer?.firstName, order.customer?.lastName]
    .filter(Boolean)
    .join(" ");

  const status = order.status || "UNKNOWN";

  return (
    <div className="flex flex-col gap-4 border-b border-slate-100 py-5 last:border-0 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          <Package size={21} />
        </div>

        <div className="min-w-0">
          <p className="break-all text-sm font-bold text-slate-900 dark:text-white">
            {order.orderNumber || "Order"}
          </p>

          {isAdmin && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <UserRound size={13} />
              <span className="truncate">
                {customerName || order.customer?.email || "Customer"}
              </span>
            </div>
          )}

          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
            {serviceNames.length
              ? serviceNames.join(", ")
              : `${items.length} order item${items.length === 1 ? "" : "s"}`}
          </p>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
            <CalendarDays size={13} />
            {formatDate(order.createdAt)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        <div className="sm:text-right">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {formatAmount(order.total)}
          </p>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {order.paymentStatus
              ? `Payment: ${formatStatus(order.paymentStatus)}`
              : "Payment status unavailable"}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
            statusStyles[status] ||
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          {formatStatus(status)}
        </span>
      </div>
    </div>
  );
}

export default function RecentOrders({
  orders = [],
  loading = false,
  role = "CUSTOMER",
}) {
  const isAdmin = role === "ADMIN";

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    )
    .slice(0, 5);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isAdmin ? "Recent Orders" : "My Recent Orders"}
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin
              ? "The latest laundry orders across your business."
              : "Your latest laundry orders and their current status."}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          <ShoppingBag size={20} />
        </div>
      </div>

      {loading ? (
        <div className="mt-6 space-y-5">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex animate-pulse items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-700" />

              <div className="flex-1">
                <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="mt-2 h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : recentOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <Package size={30} />
          </div>

          <h3 className="mt-5 text-base font-bold text-slate-900 dark:text-white">
            No orders yet
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
            {isAdmin
              ? "New customer orders will appear here when they are placed."
              : "Your laundry orders will appear here when you place an order."}
          </p>
        </div>
      ) : (
        <div className="mt-4">
          {recentOrders.map((order, index) => (
            <OrderRow
              key={order.id || order.orderNumber || index}
              order={order}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}

      {!loading && recentOrders.length > 0 && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
          <ArrowDownToLine size={15} />
          Showing the {recentOrders.length} most recent{" "}
          {isAdmin ? "business orders." : "of your orders."}
        </div>
      )}
    </section>
  );
}
