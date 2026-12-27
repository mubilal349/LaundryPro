import { useState } from "react";
import {
  Package,
  CalendarDays,
  ShoppingBag,
  ArrowDownToLine,
  UserRound,
  PieChart,
  List,
  BarChart3,
} from "lucide-react";

const STATUS_CONFIG = {
  DRAFT: {
    label: "Draft",
    color: "#94A3B8",
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
  PENDING: {
    label: "Pending",
    color: "#F59E0B",
    badge:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  CONFIRMED: {
    label: "Confirmed",
    color: "#3B82F6",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  PICKUP_SCHEDULED: {
    label: "Pickup Scheduled",
    color: "#A855F7",
    badge:
      "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  },
  PICKED_UP: {
    label: "Picked Up",
    color: "#6366F1",
    badge:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  },
  PROCESSING: {
    label: "Processing",
    color: "#4F46E5",
    badge:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  },
  READY_FOR_DELIVERY: {
    label: "Ready for Delivery",
    color: "#8B5CF6",
    badge:
      "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    color: "#06B6D4",
    badge: "bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  },
  DELIVERED: {
    label: "Delivered",
    color: "#10B981",
    badge:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "#EF4444",
    badge: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
  UNKNOWN: {
    label: "Unknown",
    color: "#64748B",
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
};

const formatStatus = (status = "UNKNOWN") =>
  STATUS_CONFIG[status]?.label ||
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

function OrderStatusOverview({ entries, total }) {
  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <PieChart size={28} className="text-slate-400 dark:text-slate-500" />
        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
          No order statistics available
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Statistics will appear here when orders are created.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white p-4 dark:bg-slate-900">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Total Orders
        </p>
        <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
          {total.toLocaleString("en")}
        </p>
      </div>

      <div className="space-y-4">
        {entries.map((item) => {
          const percentage = (item.count / total) * 100;

          return (
            <div key={item.status}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.config.color }}
                  />
                  <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                    {item.config.label}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.count.toLocaleString("en")}
                  </span>
                  <span className="w-12 text-right text-xs text-slate-500 dark:text-slate-400">
                    {percentage.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: item.config.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderStatusGraph({ entries, total }) {
  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <PieChart size={28} className="text-slate-400 dark:text-slate-500" />
        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
          No order statistics available
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          The graph will appear when orders are created.
        </p>
      </div>
    );
  }

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let accumulatedLength = 0;

  return (
    <div className="flex flex-col items-center gap-6 py-2 sm:flex-row sm:gap-5">
      <div className="relative h-40 w-40 shrink-0">
        <svg
          viewBox="0 0 120 120"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label={`Order status distribution for ${total} orders`}
        >
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-slate-200 dark:text-slate-700"
          />

          {entries.map((item) => {
            const segmentLength = (item.count / total) * circumference;
            const offset = accumulatedLength;
            accumulatedLength += segmentLength;

            return (
              <circle
                key={item.status}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={item.config.color}
                strokeWidth="12"
                strokeDasharray={`${segmentLength} ${circumference}`}
                strokeDashoffset={-offset}
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {total.toLocaleString("en")}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Total Orders
          </span>
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-3">
        {entries.map((item) => {
          const percentage = (item.count / total) * 100;

          return (
            <div
              key={item.status}
              className="flex items-center justify-between gap-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.config.color }}
                />
                <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                  {item.config.label}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {item.count}
                </span>
                <span className="w-10 text-right text-[11px] text-slate-400 dark:text-slate-500">
                  {percentage.toFixed(1)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderStatusAnalytics({ entries, total }) {
  if (total === 0) {
    return (
      <div className="py-10 text-center">
        <BarChart3 className="mx-auto text-slate-400" size={30} />
        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
          No analytics data available
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Chart data will appear when orders are created.
        </p>
      </div>
    );
  }

  const chartWidth = 640;
  const chartHeight = 320;
  const left = 48;
  const right = 16;
  const top = 30;
  const bottom = 75;

  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;

  const maxValue = Math.max(...entries.map((item) => item.count), 1);
  const tickStep = Math.max(1, Math.ceil(maxValue / 4));
  const maxAxis = tickStep * 4;
  const slotWidth = plotWidth / entries.length;
  const barWidth = Math.min(42, slotWidth * 0.58);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {total.toLocaleString("en")}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total orders analyzed
          </p>
        </div>

        <span className="rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          Order Status Report
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto w-full"
          role="img"
          aria-label="Bar chart showing order counts by status"
        >
          {/* Horizontal gridlines and Y-axis labels */}
          {Array.from({ length: 5 }, (_, index) => {
            const value = maxAxis - index * tickStep;
            const y = top + (index / 4) * plotHeight;

            return (
              <g key={value}>
                <line
                  x1={left}
                  y1={y}
                  x2={chartWidth - right}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  className="text-slate-200 dark:text-slate-700"
                />

                <text
                  x={left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="currentColor"
                  className="text-slate-500"
                >
                  {value}
                </text>
              </g>
            );
          })}

          {/* Y-axis title */}
          <text
            x="13"
            y={top + plotHeight / 2}
            transform={`rotate(-90 13 ${top + plotHeight / 2})`}
            textAnchor="middle"
            fontSize="11"
            fill="currentColor"
            className="text-slate-500"
          >
            Number of Orders
          </text>

          {/* Bars, values and status labels */}
          {entries.map((item, index) => {
            const barHeight = (item.count / maxAxis) * plotHeight;
            const x = left + index * slotWidth + (slotWidth - barWidth) / 2;
            const y = top + plotHeight - barHeight;

            const label =
              item.config.label.length > 11
                ? `${item.config.label.slice(0, 10)}…`
                : item.config.label;

            return (
              <g key={item.status}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, 0)}
                  rx="5"
                  fill={item.config.color}
                  className="transition-all duration-500"
                >
                  <title>
                    {item.config.label}: {item.count} orders
                  </title>
                </rect>

                <text
                  x={x + barWidth / 2}
                  y={Math.max(y - 8, top - 5)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="currentColor"
                  className="text-slate-700 dark:text-slate-200"
                >
                  {item.count}
                </text>

                <text
                  x={x + barWidth / 2}
                  y={top + plotHeight + 20}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  className="text-slate-500"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* X-axis */}
          <line
            x1={left}
            y1={top + plotHeight}
            x2={chartWidth - right}
            y2={top + plotHeight}
            stroke="currentColor"
            className="text-slate-300 dark:text-slate-600"
          />

          <text
            x={left + plotWidth / 2}
            y={chartHeight - 12}
            textAnchor="middle"
            fontSize="11"
            fill="currentColor"
            className="text-slate-500"
          >
            Order Status
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-200 pt-4 dark:border-slate-700">
        {entries.map((item) => (
          <div key={item.status} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: item.config.color }}
            />
            <span className="text-xs text-slate-600 dark:text-slate-400">
              {item.config.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function OrderStatusChart({ orderStatusCounts = {}, loading }) {
  const [view, setView] = useState("overview");

  const entries = Object.entries(orderStatusCounts)
    .map(([status, count]) => ({
      status,
      count: Number(count) || 0,
      config: STATUS_CONFIG[status] || STATUS_CONFIG.UNKNOWN,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const total = entries.reduce((sum, item) => sum + item.count, 0);

  const views = [
    { id: "overview", label: "Overview", Icon: List },
    { id: "graph", label: "Graph", Icon: PieChart },
    { id: "analytics", label: "Chart", Icon: BarChart3 },
  ];

  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/30 sm:p-5">
      <div className="mb-5 space-y-4">
        <div className="flex items-center gap-2">
          <PieChart size={18} className="text-teal-600 dark:text-teal-400" />

          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Order Status Overview
          </h3>
        </div>

        <div className="grid w-full grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          {views.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              className={`flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-1 py-2.5 text-[11px] font-semibold transition-colors sm:px-2 sm:text-xs ${
                view === id
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={14} className="shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-5">
          <div className="h-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
          <div className="h-32 rounded-xl bg-slate-200 dark:bg-slate-700" />
          <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
      ) : (
        <>
          {view === "overview" && (
            <OrderStatusOverview entries={entries} total={total} />
          )}

          {view === "graph" && (
            <OrderStatusGraph entries={entries} total={total} />
          )}

          {view === "analytics" && (
            <OrderStatusAnalytics entries={entries} total={total} />
          )}
        </>
      )}
    </div>
  );
}

function OrderRow({ order, isAdmin }) {
  const items = order.items ?? [];

  const serviceNames = [
    ...new Set(items.map((item) => item.service?.name).filter(Boolean)),
  ];

  const customerName = [order.customer?.firstName, order.customer?.lastName]
    .filter(Boolean)
    .join(" ");

  const status = order.status || "UNKNOWN";
  const statusStyle =
    STATUS_CONFIG[status]?.badge || STATUS_CONFIG.UNKNOWN.badge;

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
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle}`}
        >
          {formatStatus(status)}
        </span>
      </div>
    </div>
  );
}

export default function RecentOrders({
  orders = [],
  orderStatusCounts = {},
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
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-6 md:p-7">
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

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* LEFT: Latest Activity */}
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Latest Activity
            </h3>

            <span className="text-xs text-slate-400 dark:text-slate-500">
              {recentOrders.length}{" "}
              {recentOrders.length === 1 ? "order" : "orders"}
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
          ) : recentOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package
                size={28}
                className="text-slate-400 dark:text-slate-500"
              />

              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                No orders yet
              </h3>

              <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {isAdmin
                  ? "New customer orders will appear here when they are placed."
                  : "Your laundry orders will appear here when you place an order."}
              </p>
            </div>
          ) : (
            <div>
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
        </div>

        {/* RIGHT: Order Status Overview */}
        <div className="min-w-0 lg:border-l lg:border-slate-100 lg:pl-6 dark:lg:border-slate-800">
          <OrderStatusChart
            orderStatusCounts={orderStatusCounts}
            loading={loading}
          />
        </div>
      </div>
    </section>
  );
}
